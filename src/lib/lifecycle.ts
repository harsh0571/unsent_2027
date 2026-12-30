import {
  FALLBACK_LOCK_AT,
  getLockTimestamp,
  isCapsuleLocked as checkCapsuleLocked,
  isStaticArchive,
} from "@/lib/capsule";

export const DEFAULT_LOCK_AT = FALLBACK_LOCK_AT;

export function getCapsuleLockAt(): string {
  return process.env.NEXT_PUBLIC_CAPSULE_LOCK_AT?.trim() || FALLBACK_LOCK_AT;
}

export function isStaticArchiveMode(): boolean {
  return isStaticArchive();
}

export function getLockTimestampMs(): number {
  return getLockTimestamp();
}

export function isCapsuleLocked(nowMs?: number): boolean {
  if (nowMs === undefined) {
    return checkCapsuleLocked();
  }
  return isStaticArchive() || nowMs >= getLockTimestamp();
}

export function formatTimeRemaining(lockAtIso: string, nowMs: number = Date.now()): string {
  const target = Date.parse(lockAtIso);
  if (Number.isNaN(target)) {
    return "Capsule active";
  }
  const diffMs = target - nowMs;
  if (diffMs <= 0) {
    return "Locked";
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days}d ${hours}h left`;
  }
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, "0")}m left`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")} left`;
}

export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) {
    return "just now";
  }
  const diffSeconds = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSeconds < 45) return "just now";
  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
