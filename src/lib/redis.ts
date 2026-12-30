import "server-only";
import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

export const DUP_TTL_SECONDS = 600; // 10 minutes

export const REDIS_KEYS = {
  incomingQueue: "queue:incoming_texts",
  dirtyReactions: "unsent:dirty_reactions",
  deltaLike: (textId: string) => `unsent:delta:like:${textId}`,
  deltaDislike: (textId: string) => `unsent:delta:dislike:${textId}`,
  dupKey: (sha256Prefix: string) => `unsent:dup:${sha256Prefix}`,
  flushLock: "unsent:lock:flush",
  lastPulseAt: "unsent:meta:last_pulse_at",
  pendingSincePulse: "unsent:meta:pending_since_pulse",
  lastFlushAt: "unsent:meta:last_flush_at",
} as const;

let cachedRedis: Redis | null | undefined;
let cachedSubmitLimiter: Ratelimit | null | undefined;
let cachedReactLimiter: Ratelimit | null | undefined;

export function isRedisConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

export function getRedis(): Redis | null {
  if (!isRedisConfigured()) {
    return null;
  }
  if (cachedRedis !== undefined) {
    return cachedRedis;
  }
  cachedRedis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!.trim(),
    token: process.env.UPSTASH_REDIS_REST_TOKEN!.trim(),
  });
  return cachedRedis;
}

/**
 * Submit limiter: 5 requests / 15 minutes per IP (sliding window).
 */
export function getSubmitRateLimiter(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (cachedSubmitLimiter !== undefined) {
    return cachedSubmitLimiter;
  }
  cachedSubmitLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "15 m"),
    analytics: false,
    prefix: "unsent:rl:submit",
  });
  return cachedSubmitLimiter;
}

/**
 * React limiter: 60 requests / 1 minute per IP (sliding window).
 */
export function getReactRateLimiter(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (cachedReactLimiter !== undefined) {
    return cachedReactLimiter;
  }
  cachedReactLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(60, "1 m"),
    analytics: false,
    prefix: "unsent:rl:react",
  });
  return cachedReactLimiter;
}

export function getHashedClientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const realIp = headers.get("x-real-ip");
  const cfIp = headers.get("cf-connecting-ip");
  const rawIp =
    forwarded?.split(",")[0]?.trim() ||
    realIp?.trim() ||
    cfIp?.trim() ||
    "unknown";
  const salt = process.env.CRON_SECRET?.trim() || "unsent-2027-ephemeral-salt";
  return createHash("sha256").update(`${salt}:${rawIp}`).digest("hex").slice(0, 24);
}

export function getDuplicateHashPrefix(recipient: string, body: string): string {
  const normalized = `${recipient.toLowerCase().trim()}::${body
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()}`;
  return createHash("sha256").update(normalized).digest("hex").slice(0, 20);
}
