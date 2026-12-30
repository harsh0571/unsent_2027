import { NextResponse } from "next/server";
import { isCapsuleLocked } from "@/lib/capsule";
import { scanSubmission } from "@/lib/moderation/scanner";
import {
  DUP_TTL_SECONDS,
  getDuplicateHashPrefix,
  getHashedClientKey,
  getRedis,
  getSubmitRateLimiter,
  REDIS_KEYS,
} from "@/lib/redis";
import type { QueuedSubmission } from "@/lib/types";
import { submitSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * POST /api/submit
 * STRICTLY 0 LLM TOKENS.
 * Never exposes riskTier or flagReasons to the client.
 */
export async function POST(request: Request) {
  if (isCapsuleLocked()) return NextResponse.json({ error: "Capsule is permanently locked." }, { status: 410 });

  const redis = getRedis();
  const limiter = getSubmitRateLimiter();
  if (!redis || !limiter) {
    return NextResponse.json(
      { error: "Queue backend is not configured." },
      { status: 503 }
    );
  }

  // Enforce submit IP rate limit (5 / 15 min)
  const clientKey = getHashedClientKey(request.headers);
  try {
    const rate = await limiter.limit(clientKey);
    if (!rate.success) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((rate.reset - Date.now()) / 1000)
      );
      return NextResponse.json(
        {
          error: "Too many submissions — you can send up to 5 texts every 15 minutes.",
          retryAfterSec,
        },
        { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
      );
    }
  } catch (err) {
    console.error("[POST /api/submit] Rate limit error:", err);
    return NextResponse.json(
      { error: "Rate limiter unavailable. Please try again shortly." },
      { status: 503 }
    );
  }

  let rawPayload: unknown;
  try {
    rawPayload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = submitSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid submission." },
      { status: 400 }
    );
  }

  const { client_id, recipient, body, tag } = parsed.data;
  const city = parsed.data.city || "Somewhere Awake";

  // Check duplicate hash in Redis (10-minute TTL)
  const dupKey = REDIS_KEYS.dupKey(getDuplicateHashPrefix(recipient, body));
  try {
    const claimed = await redis.set(dupKey, "1", {
      nx: true,
      ex: DUP_TTL_SECONDS,
    });
    if (!claimed) {
      return NextResponse.json(
        { error: "That exact text was already dropped recently." },
        { status: 409 }
      );
    }
  } catch (err) {
    console.error("[POST /api/submit] Duplicate check error:", err);
    return NextResponse.json(
      { error: "Queue backend unavailable. Please try again." },
      { status: 503 }
    );
  }

  // 0-token deterministic safety scan
  const scan = scanSubmission({ recipient, body, city });

  const queuedSubmission: QueuedSubmission = {
    client_id,
    recipient,
    body,
    city,
    tag,
    riskTier: scan.riskTier,
    flagReasons: scan.flagReasons,
    submittedAt: new Date().toISOString(),
  };

  try {
    await redis.lpush(
      REDIS_KEYS.incomingQueue,
      JSON.stringify(queuedSubmission)
    );
  } catch (err) {
    console.error("[POST /api/submit] LPUSH error:", err);
    await redis.del(dupKey).catch(() => undefined);
    return NextResponse.json(
      { error: "Could not queue your text right now." },
      { status: 503 }
    );
  }

  // Intentionally NEVER expose riskTier or flagReasons to the client
  return NextResponse.json(
    { status: "queued", client_id },
    { status: 202 }
  );
}
