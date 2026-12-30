import { NextResponse } from "next/server";
import { isCapsuleLocked } from "@/lib/capsule";
import {
  getHashedClientKey,
  getReactRateLimiter,
  getRedis,
  REDIS_KEYS,
} from "@/lib/redis";
import { reactSchema, uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * POST /api/react
 * STRICTLY 0 LLM TOKENS & 0 DB WRITES.
 */
export async function POST(request: Request) {
  if (isCapsuleLocked()) return NextResponse.json({ error: "Capsule is permanently locked." }, { status: 410 });

  const redis = getRedis();
  const limiter = getReactRateLimiter();
  if (!redis || !limiter) {
    return NextResponse.json(
      { error: "Reaction buffer is not configured." },
      { status: 503 }
    );
  }

  // Enforce react IP rate limit (60 / 1 min)
  const clientKey = getHashedClientKey(request.headers);
  try {
    const rate = await limiter.limit(clientKey);
    if (!rate.success) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((rate.reset - Date.now()) / 1000)
      );
      return NextResponse.json(
        { error: "Slow down a second.", retryAfterSec },
        { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
      );
    }
  } catch (err) {
    console.error("[POST /api/react] Rate limit error:", err);
    return NextResponse.json(
      { error: "Rate limiter unavailable." },
      { status: 503 }
    );
  }

  let rawPayload: unknown;
  try {
    rawPayload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = reactSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid reaction payload." },
      { status: 400 }
    );
  }

  const { textId, type, delta } = parsed.data;

  // Local-only unapproved shadow posts are not in Postgres yet — return 200 without touching Redis
  if (textId.startsWith("shadow:") || !uuidSchema.safeParse(textId).success) {
    return NextResponse.json({ ok: true });
  }

  const deltaKey =
    type === "like"
      ? REDIS_KEYS.deltaLike(textId)
      : REDIS_KEYS.deltaDislike(textId);

  try {
    const pipeline = redis.pipeline();
    pipeline.incrby(deltaKey, delta);
    pipeline.sadd(REDIS_KEYS.dirtyReactions, textId);
    await pipeline.exec();
  } catch (err) {
    console.error("[POST /api/react] Redis pipeline error:", err);
    return NextResponse.json(
      { error: "Could not buffer reaction." },
      { status: 503 }
    );
  }

  return NextResponse.json({ ok: true });
}
