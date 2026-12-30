import { randomUUID, timingSafeEqual } from "node:crypto";
import { Receiver } from "@upstash/qstash";
import { NextResponse } from "next/server";
import { isCapsuleLocked } from "@/lib/capsule";
import {
  isAzureConfigured,
  runBatchModerationAndPulse,
} from "@/lib/moderation/batch-ai";
import { getRedis, REDIS_KEYS } from "@/lib/redis";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { TAGS, type QueuedSubmission, type TextTag } from "@/lib/types";
import { uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const REACTION_FLUSH_MAX = 200;
const QUEUE_DRAIN_MAX = 80;

function timingSafeBearerMatch(
  authHeader: string | null,
  secret: string | undefined
): boolean {
  if (!authHeader || !secret) return false;
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

async function isAuthorizedWorker(
  request: Request,
  rawBody: string
): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (timingSafeBearerMatch(request.headers.get("authorization"), cronSecret)) {
    return true;
  }

  const signature = request.headers.get("upstash-signature");
  const currentSigningKey = process.env.QSTASH_CURRENT_SIGNING_KEY?.trim();
  const nextSigningKey = process.env.QSTASH_NEXT_SIGNING_KEY?.trim();

  if (signature && currentSigningKey && nextSigningKey) {
    try {
      const receiver = new Receiver({
        currentSigningKey,
        nextSigningKey,
      });
      return await receiver.verify({
        signature,
        body: rawBody,
      });
    } catch {
      return false;
    }
  }

  return false;
}

function parseQueuedSubmission(raw: unknown): QueuedSubmission | null {
  try {
    const obj = typeof raw === "string" ? (JSON.parse(raw) as unknown) : raw;
    if (!obj || typeof obj !== "object") return null;
    const c = obj as Partial<QueuedSubmission>;
    if (
      typeof c.client_id !== "string" ||
      typeof c.recipient !== "string" ||
      typeof c.body !== "string"
    ) {
      return null;
    }
    const tag: TextTag =
      typeof c.tag === "string" && (TAGS as readonly string[]).includes(c.tag)
        ? (c.tag as TextTag)
        : "confession";
    return {
      client_id: c.client_id,
      recipient: c.recipient.slice(0, 40),
      body: c.body.slice(0, 220),
      city:
        typeof c.city === "string" && c.city.trim()
          ? c.city.trim().slice(0, 32)
          : "Somewhere Awake",
      tag,
      riskTier: c.riskTier === "FLAGGED" ? "FLAGGED" : "CLEAN",
      flagReasons: Array.isArray(c.flagReasons)
        ? c.flagReasons.map((r) => String(r))
        : [],
      submittedAt:
        typeof c.submittedAt === "string"
          ? c.submittedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function runFlush(request: Request, rawBody: string) {
  const authorized = await isAuthorizedWorker(request, rawBody);
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const redis = getRedis();
  const admin = getSupabaseAdmin();
  if (!redis || !admin) {
    return NextResponse.json(
      { error: "Redis or Supabase admin backend is not configured." },
      { status: 503 }
    );
  }

  // Acquire short distributed lock so overlapping cron fires never collide
  const lockToken = randomUUID();
  const lockAcquired = await redis.set(REDIS_KEYS.flushLock, lockToken, {
    nx: true,
    ex: 55,
  });
  if (!lockAcquired) {
    return NextResponse.json({
      flushedReactions: 0,
      processedCount: 0,
      approvedCount: 0,
      discardedCount: 0,
      pulseCreated: false,
      skipped: true,
    });
  }

  let flushedReactions = 0;
  let processedCount = 0;
  let approvedCount = 0;
  let discardedCount = 0;
  let pulseCreated = false;

  try {
    // STEP 1 — Flush Reactions (SPOP + GETDEL + atomic RPC floored at 0)
    const popped = await redis.spop<string[] | string | null>(
      REDIS_KEYS.dirtyReactions,
      REACTION_FLUSH_MAX
    );
    const dirtyIds = Array.isArray(popped)
      ? popped
      : typeof popped === "string"
        ? [popped]
        : [];

    for (const textId of dirtyIds) {
      if (!uuidSchema.safeParse(textId).success) continue;

      const [likeRaw, dislikeRaw] = await Promise.all([
        redis.getdel<string | number | null>(REDIS_KEYS.deltaLike(textId)),
        redis.getdel<string | number | null>(REDIS_KEYS.deltaDislike(textId)),
      ]);
      const likeDelta = Math.trunc(Number(likeRaw ?? 0) || 0);
      const dislikeDelta = Math.trunc(Number(dislikeRaw ?? 0) || 0);

      if (likeDelta === 0 && dislikeDelta === 0) continue;

      const { error: rpcErr } = await admin.rpc("increment_text_reactions", {
        p_text_id: textId,
        p_like_delta: likeDelta,
        p_dislike_delta: dislikeDelta,
      });

      if (rpcErr) {
        // Restore deltas + dirty ID if DB update failed
        const restore = redis.pipeline();
        if (likeDelta !== 0) {
          restore.incrby(REDIS_KEYS.deltaLike(textId), likeDelta);
        }
        if (dislikeDelta !== 0) {
          restore.incrby(REDIS_KEYS.deltaDislike(textId), dislikeDelta);
        }
        restore.sadd(REDIS_KEYS.dirtyReactions, textId);
        await restore.exec();
        console.error("[worker/flush] Reaction RPC error:", rpcErr);
        continue;
      }

      flushedReactions += 1;
    }

    // STEP 2 — Drain up to 80 items from queue:incoming_texts (FIFO: LPUSH + RPOP)
    const incoming: QueuedSubmission[] = [];
    for (let i = 0; i < QUEUE_DRAIN_MAX; i += 1) {
      const raw = await redis.rpop<unknown>(REDIS_KEYS.incomingQueue);
      if (raw === null || raw === undefined) break;
      const parsed = parseQueuedSubmission(raw);
      if (parsed) {
        incoming.push(parsed);
      }
    }

    processedCount = incoming.length;

    const cleanItems = incoming.filter((item) => item.riskTier === "CLEAN");
    const flaggedItems = incoming.filter((item) => item.riskTier === "FLAGGED");

    // STEP 3 — Single Batched LLM Call (only if flaggedItems > 0 || cleanItems >= 5)
    const approvedFlagged: QueuedSubmission[] = [];
    const auditRows: Array<{
      client_id: string;
      risk_tier: "CLEAN" | "FLAGGED";
      flag_reasons: string[];
      decision: "APPROVED" | "DISCARDED";
      ai_reason: string | null;
    }> = cleanItems.map((item) => ({
      client_id: item.client_id,
      risk_tier: "CLEAN",
      flag_reasons: [],
      decision: "APPROVED",
      ai_reason: null,
    }));

    let generatedPulse: {
      headline: string;
      summary: string;
      mood_breakdown: Array<{ label: string; pct: number }>;
    } | null = null;

    const shouldInvokeAi =
      flaggedItems.length > 0 || cleanItems.length >= 5;

    if (shouldInvokeAi) {
      if (!isAzureConfigured()) {
        // Safe fallback when Azure isn't configured: discard flagged, still publish clean
        for (const item of flaggedItems) {
          auditRows.push({
            client_id: item.client_id,
            risk_tier: "FLAGGED",
            flag_reasons: item.flagReasons,
            decision: "DISCARDED",
            ai_reason: "ai_fallback_discard",
          });
          discardedCount += 1;
        }
      } else {
        try {
          const aiResult = await runBatchModerationAndPulse(
            cleanItems,
            flaggedItems
          );

          const decisionMap = new Map(
            aiResult.moderation_decisions.map((d) => [d.client_id, d])
          );

          for (const item of flaggedItems) {
            const decision = decisionMap.get(item.client_id);
            if (decision && decision.action === "APPROVE") {
              approvedFlagged.push(item);
              auditRows.push({
                client_id: item.client_id,
                risk_tier: "FLAGGED",
                flag_reasons: item.flagReasons,
                decision: "APPROVED",
                ai_reason: decision.reason.slice(0, 100),
              });
            } else {
              auditRows.push({
                client_id: item.client_id,
                risk_tier: "FLAGGED",
                flag_reasons: item.flagReasons,
                decision: "DISCARDED",
                ai_reason: decision
                  ? decision.reason.slice(0, 100)
                  : "ai_fallback_discard",
              });
              discardedCount += 1;
            }
          }

          if (
            aiResult.pulse &&
            cleanItems.length + approvedFlagged.length >= 5
          ) {
            generatedPulse = aiResult.pulse;
          }
        } catch (err) {
          console.error("[worker/flush] Batched AI call failed:", err);
          // Safely discard flagged items so cleanItems still publish and pipeline never crashes
          for (const item of flaggedItems) {
            auditRows.push({
              client_id: item.client_id,
              risk_tier: "FLAGGED",
              flag_reasons: item.flagReasons,
              decision: "DISCARDED",
              ai_reason: "ai_fallback_discard",
            });
            discardedCount += 1;
          }
        }
      }
    }

    // STEP 4 — Bulk DB Commit
    const approvedItems = [...cleanItems, ...approvedFlagged];
    approvedCount = approvedItems.length;

    if (approvedItems.length > 0) {
      const insertRows = approvedItems.map((item) => ({
        client_id: item.client_id,
        recipient: item.recipient,
        body: item.body,
        city: item.city,
        tag: item.tag,
      }));

      const { error: insertErr } = await admin
        .from("unsent_texts")
        .upsert(insertRows, {
          onConflict: "client_id",
          ignoreDuplicates: true,
        });

      if (insertErr) {
        // Re-queue approved clean items if DB commit fails
        await redis.rpush(
          REDIS_KEYS.incomingQueue,
          ...approvedItems.map((item) => JSON.stringify(item))
        );
        throw new Error(`Bulk unsent_texts upsert failed: ${insertErr.message}`);
      }
    }

    if (auditRows.length > 0) {
      const { error: auditErr } = await admin
        .from("moderation_audit")
        .insert(auditRows);
      if (auditErr) {
        console.error("[worker/flush] moderation_audit insert error:", auditErr);
      }
    }

    if (generatedPulse) {
      const { error: pulseErr } = await admin.from("pulse_cards").insert({
        headline: generatedPulse.headline.slice(0, 60),
        summary: generatedPulse.summary.slice(0, 180),
        mood_breakdown: generatedPulse.mood_breakdown,
        batch_size: approvedItems.length,
      });
      if (!pulseErr) {
        pulseCreated = true;
      } else {
        console.error("[worker/flush] pulse_cards insert error:", pulseErr);
      }
    }

    await redis.set(REDIS_KEYS.lastFlushAt, new Date().toISOString());

    return NextResponse.json({
      flushedReactions,
      processedCount,
      approvedCount,
      discardedCount,
      pulseCreated,
    });
  } catch (err) {
    console.error("[worker/flush] Fatal error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Worker flush failed." },
      { status: 500 }
    );
  } finally {
    try {
      await redis.eval(
        `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`,
        [REDIS_KEYS.flushLock],
        [lockToken]
      );
    } catch {
      // Lock expires automatically after 55s
    }
  }
}

export async function POST(request: Request) {
  if (isCapsuleLocked()) return NextResponse.json({ error: "Capsule is permanently locked." }, { status: 410 });
  const rawBody = await request.text();
  return runFlush(request, rawBody);
}

export async function GET(request: Request) {
  if (isCapsuleLocked()) return NextResponse.json({ error: "Capsule is permanently locked." }, { status: 410 });
  return runFlush(request, "");
}
