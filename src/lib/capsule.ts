export const FALLBACK_LOCK_AT = "2027-01-01T18:30:00Z";

export function isStaticArchive(): boolean {
  return process.env.NEXT_PUBLIC_STATIC_ARCHIVE === "true";
}

export function getLockTimestamp(): number {
  const raw = process.env.NEXT_PUBLIC_CAPSULE_LOCK_AT?.trim();
  if (!raw) {
    return Date.parse(FALLBACK_LOCK_AT);
  }
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? Date.parse(FALLBACK_LOCK_AT) : parsed;
}

export function isCapsuleLocked(): boolean {
  return isStaticArchive() || Date.now() >= getLockTimestamp();
}
