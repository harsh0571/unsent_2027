import "server-only";
import { loadCapsuleArchive } from "@/lib/archive";
import {
  getLockTimestamp,
  isCapsuleLocked,
  isStaticArchive,
} from "@/lib/capsule";
import { getRedis, REDIS_KEYS } from "@/lib/redis";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type {
  FeedItem,
  FeedResponse,
  PulseCardData,
  TextTag,
  UnsentText,
} from "@/lib/types";

interface DbTextRow {
  id: string;
  client_id: string;
  recipient: string;
  body: string;
  city: string;
  tag: TextTag;
  likes: number;
  dislikes: number;
  created_at: string;
}

interface DbPulseRow {
  id: string;
  headline: string;
  summary: string;
  mood_breakdown: PulseCardData["mood_breakdown"] | null;
  batch_size: number;
  created_at: string;
}

/**
 * Interleave 1 pulse_card after every 6 unsent_texts cards (starting at index 3:
 * after index 3, 9, 15, ...).
 */
export function interleaveFeedItems(
  texts: UnsentText[],
  pulses: PulseCardData[]
): FeedItem[] {
  const items: FeedItem[] = [];
  let pulseIdx = 0;

  for (let i = 0; i < texts.length; i += 1) {
    const text = texts[i];
    if (!text) continue;
    items.push({ type: "text", data: text });

    if (pulseIdx < pulses.length && i >= 3 && (i - 3) % 6 === 0) {
      const pulse = pulses[pulseIdx];
      if (pulse) {
        items.push({ type: "pulse", data: pulse });
        pulseIdx += 1;
      }
    }
  }

  return items;
}

export async function getFeedData(options: {
  tag?: TextTag | "all" | null;
  limit?: number;
}): Promise<FeedResponse> {
  const limit = Math.min(Math.max(options.limit ?? 40, 1), 100);
  const tag = options.tag && options.tag !== "all" ? options.tag : null;
  const lockAt = getLockTimestamp();
  const locked = isCapsuleLocked();

  // Static Archive Mode — zero Supabase/Redis calls
  if (isStaticArchive()) {
    const archive = await loadCapsuleArchive();
    if (!archive) {
      return {
        items: [],
        locked: true,
        lockAt,
        totalCount: 0,
        source: "archive",
      };
    }

    const items = tag
      ? archive.items
          .filter((item) => item.type === "text" && item.data.tag === tag)
          .slice(0, limit)
      : archive.items.slice(0, limit);

    const totalCount = tag
      ? archive.items.filter((item) => item.type === "text" && item.data.tag === tag)
          .length
      : archive.stats.totalTexts;

    return {
      items,
      locked: true,
      lockAt,
      totalCount,
      source: "archive",
    };
  }

  // Live Mode
  const admin = getSupabaseAdmin();
  if (!admin || !isSupabaseAdminConfigured()) {
    return {
      items: [],
      locked,
      lockAt,
      totalCount: 0,
      source: "unconfigured",
    };
  }

  let textQuery = admin
    .from("unsent_texts")
    .select("id, client_id, recipient, body, city, tag, likes, dislikes, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (tag) {
    textQuery = textQuery.eq("tag", tag);
  }

  const [textsRes, pulsesRes] = await Promise.all([
    textQuery,
    tag
      ? Promise.resolve({ data: [] as DbPulseRow[], error: null })
      : admin
          .from("pulse_cards")
          .select("id, headline, summary, mood_breakdown, batch_size, created_at")
          .order("created_at", { ascending: false })
          .limit(5),
  ]);

  if (textsRes.error) {
    throw new Error(`Failed reading unsent_texts: ${textsRes.error.message}`);
  }

  const texts: UnsentText[] = ((textsRes.data ?? []) as DbTextRow[]).map((row) => ({
    id: row.id,
    client_id: row.client_id,
    recipient: row.recipient,
    body: row.body,
    city: row.city,
    tag: row.tag,
    likes: row.likes,
    dislikes: row.dislikes,
    created_at: row.created_at,
  }));

  const pulses: PulseCardData[] = ((pulsesRes.data ?? []) as DbPulseRow[]).map(
    (row) => ({
      id: row.id,
      headline: row.headline,
      summary: row.summary,
      mood_breakdown: Array.isArray(row.mood_breakdown) ? row.mood_breakdown : [],
      batch_size: row.batch_size,
      created_at: row.created_at,
    })
  );

  // Merge live Redis reaction deltas in ONE batched MGET
  const redis = getRedis();
  if (!locked && redis && texts.length > 0) {
    try {
      const keys = texts.flatMap((t) => [
        REDIS_KEYS.deltaLike(t.id),
        REDIS_KEYS.deltaDislike(t.id),
      ]);
      const values = await redis.mget<Array<string | number | null>>(...keys);
      for (let i = 0; i < texts.length; i += 1) {
        const text = texts[i];
        if (!text) continue;
        const deltaLike = Number(values[i * 2] ?? 0) || 0;
        const deltaDislike = Number(values[i * 2 + 1] ?? 0) || 0;
        text.likes = Math.max(0, text.likes + deltaLike);
        text.dislikes = Math.max(0, text.dislikes + deltaDislike);
      }
    } catch (err) {
      console.error("[getFeedData] Redis MGET delta merge failed:", err);
    }
  }

  const items = tag
    ? texts.map((t): FeedItem => ({ type: "text", data: t }))
    : interleaveFeedItems(texts, pulses);

  return {
    items,
    locked,
    lockAt,
    totalCount: textsRes.count ?? texts.length,
    source: "live",
  };
}

export async function getTextById(id: string): Promise<UnsentText | null> {
  if (isStaticArchive()) {
    const archive = await loadCapsuleArchive();
    const match = archive?.items.find(
      (item) => item.type === "text" && item.data.id === id
    );
    return match && match.type === "text" ? match.data : null;
  }

  const admin = getSupabaseAdmin();
  if (!admin) return null;

  const { data, error } = await admin
    .from("unsent_texts")
    .select("id, client_id, recipient, body, city, tag, likes, dislikes, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;

  const row = data as DbTextRow;
  const result: UnsentText = {
    id: row.id,
    client_id: row.client_id,
    recipient: row.recipient,
    body: row.body,
    city: row.city,
    tag: row.tag,
    likes: row.likes,
    dislikes: row.dislikes,
    created_at: row.created_at,
  };

  const redis = getRedis();
  if (!isCapsuleLocked() && redis) {
    try {
      const [deltaLikeRaw, deltaDislikeRaw] = await redis.mget<
        Array<string | number | null>
      >(REDIS_KEYS.deltaLike(id), REDIS_KEYS.deltaDislike(id));
      result.likes = Math.max(0, result.likes + (Number(deltaLikeRaw ?? 0) || 0));
      result.dislikes = Math.max(
        0,
        result.dislikes + (Number(deltaDislikeRaw ?? 0) || 0)
      );
    } catch {
      // Return persisted counts if Redis is temporarily unreachable
    }
  }

  return result;
}
