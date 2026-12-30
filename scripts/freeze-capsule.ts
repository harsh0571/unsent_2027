import { config as loadEnv } from "dotenv";
import { mkdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  CapsuleArchive,
  FeedItem,
  PulseCardData,
  UnsentText,
} from "../src/lib/types";

loadEnv({ path: path.join(process.cwd(), ".env.local") });
loadEnv({ path: path.join(process.cwd(), ".env") });

async function fetchAllTexts(supabase: SupabaseClient): Promise<UnsentText[]> {
  const pageSize = 1000;
  let from = 0;
  const all: UnsentText[] = [];

  while (true) {
    const { data, error } = await supabase
      .from("unsent_texts")
      .select("id, client_id, recipient, body, city, tag, likes, dislikes, created_at")
      .order("likes", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(`Failed reading unsent_texts: ${error.message}`);
    }

    const batch = (data ?? []) as UnsentText[];
    all.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }

  return all;
}

function interleaveFeedItems(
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

function computeTopCity(texts: UnsentText[]): string {
  const counts = new Map<string, number>();
  for (const t of texts) {
    const city = t.city?.trim() || "Somewhere Awake";
    counts.set(city, (counts.get(city) ?? 0) + 1);
  }
  let topCity = "Somewhere Awake";
  let highest = 0;
  for (const [city, count] of counts.entries()) {
    if (count > highest) {
      highest = count;
      topCity = city;
    }
  }
  return topCity;
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceKey) {
    console.error(
      "Error: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local or your environment."
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log("Fetching approved unsent_texts and pulse_cards from Supabase...");
  const [texts, pulsesRes] = await Promise.all([
    fetchAllTexts(supabase),
    supabase
      .from("pulse_cards")
      .select("id, headline, summary, mood_breakdown, batch_size, created_at")
      .order("created_at", { ascending: false }),
  ]);

  if (pulsesRes.error) {
    throw new Error(`Failed reading pulse_cards: ${pulsesRes.error.message}`);
  }

  const pulses = ((pulsesRes.data ?? []) as PulseCardData[]).map((p) => ({
    ...p,
    mood_breakdown: Array.isArray(p.mood_breakdown) ? p.mood_breakdown : [],
  }));

  const totalReactions = texts.reduce(
    (sum, t) => sum + (t.likes ?? 0) + (t.dislikes ?? 0),
    0
  );
  const topCity = computeTopCity(texts);
  const items = interleaveFeedItems(texts, pulses);

  const archive: CapsuleArchive = {
    frozenAt: new Date().toISOString(),
    stats: {
      totalTexts: texts.length,
      totalReactions,
      topCity,
    },
    items,
  };

  const publicDir = path.join(process.cwd(), "public");
  await mkdir(publicDir, { recursive: true });
  const targetPath = path.join(publicDir, "capsule-2027.json");
  const tempPath = `${targetPath}.tmp`;

  await writeFile(tempPath, JSON.stringify(archive, null, 2), "utf8");
  await rename(tempPath, targetPath);

  console.log(`Saved ${targetPath}`);
  console.log(`  totalTexts:     ${archive.stats.totalTexts}`);
  console.log(`  totalReactions: ${archive.stats.totalReactions}`);
  console.log(`  topCity:        ${archive.stats.topCity}`);
  console.log(`  pulses:         ${pulses.length}`);
  console.log("");
  console.log(
    "Set NEXT_PUBLIC_STATIC_ARCHIVE=true, disable QStash schedule, and redeploy for $0/month permanent archive."
  );
}

main().catch((err) => {
  console.error("Freeze failed:", err);
  process.exit(1);
});
