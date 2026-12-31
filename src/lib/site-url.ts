export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL?.trim(),
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : undefined,
    process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL.trim()}`
      : undefined,
    "http://localhost:3000",
  ];

  const chosen = candidates.find((c): c is string => Boolean(c)) ?? "http://localhost:3000";
  const normalized = chosen.replace(/\/+$/, "");

  try {
    new URL(normalized);
    return normalized;
  } catch {
    return "http://localhost:3000";
  }
}

export function getDisplayDomain(): string {
  return getSiteUrl().replace(/^https?:\/\//i, "");
}
