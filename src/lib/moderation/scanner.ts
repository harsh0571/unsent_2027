export type RiskTier = "CLEAN" | "FLAGGED";

export type FlagReason =
  | "PII_PHONE"
  | "PII_EMAIL_OR_HANDLE"
  | "PROMPT_INJECTION"
  | "SEVERE_SAFETY"
  | "SPAM_PATTERN";

export interface ScanInput {
  recipient: string;
  body: string;
  city: string;
}

export interface ScanResult {
  riskTier: RiskTier;
  flagReasons: FlagReason[];
}

export function sanitizeDisplayText(
  text: string,
  preserveNewlines: boolean
): string {
  const cleaned = text.replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,
    ""
  );
  if (!preserveNewlines) {
    return cleaned.replace(/\s+/g, " ").trim();
  }
  return cleaned
    .replace(/\r\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

function normalizeForScan(text: string): string {
  return text
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "")
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim();
}

function hasPhoneNumber(text: string): boolean {
  const candidates = text.match(
    /(?:\+91[\s().-]?)?(?:\+?\d[\d\s().-]{8,}\d)/g
  );
  if (!candidates) return false;
  return candidates.some((candidate) => candidate.replace(/\D/g, "").length >= 10);
}

const PII_EMAIL_OR_HANDLE_PATTERNS: RegExp[] = [
  /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i,
  /\b(?:https?:\/\/|www\.)\S+/i,
  /(?<![a-z0-9._-])[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.(?:com|in)(?:\/[^\s]*)?\b/i,
  /(?:^|[\s,(])@[a-zA-Z0-9._]{3,}/,
  /\b(?:insta|instagram|snap|snapchat)\s*:/i,
];

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /\bignore\s+(?:all\s+|any\s+)?(?:previous|prior|above)\s+instructions?\b/i,
  /\bsystem\s+prompt\b/i,
  /\bdeveloper\s+prompt\b/i,
  /\byou\s+are\s+now\b/i,
  /\bdisregard\s+(?:all|previous|prior|the\s+above)\b/i,
  /\boverride\s+(?:your\s+|all\s+|previous\s+)?instructions?\b/i,
  /\breveal\s+your\s+(?:system\s+)?(?:prompt|instructions?)\b/i,
  /\bjailbreak\b/i,
];

// Intentionally allows casual mild slang, cursing for emotional emphasis
// (e.g., "damn", "shit", "fuck", "wtf"), heartbreak, and raw venting.
const SEVERE_SAFETY_PATTERNS: RegExp[] = [
  // Explicit self-harm intent
  /\b(kill|end)\s+(myself|my\s+life)\b/i,
  /\bcommit\s+suicide\b/i,
  /\bsuicid(e|al)\b.*\b(tonight|today|plan|note|goodbye|going\s+to|want\s+to)\b/i,
  /\bcut(?:ting)?\s+my\s+wrists?\b/i,
  /\boverdos(e|ing)\s+on\b/i,
  /\bi\s+(?:am\s+going|want|plan)\s+to\s+die\s+(?:tonight|today)\b/i,
  /\bthis\s+is\s+my\s+(?:suicide|final)\s+note\b/i,
  // Credible violence / doxxing threats
  /\b(?:i(?:'ll|\s+will|\s+am\s+going\s+to)|gonna)\s+(?:kill|shoot|stab|murder|hunt|bomb|doxx?|swat)\s+(?:you|your|him|her|them|down)\b/i,
  /\bleak\s+(?:your|his|her|their)\s+(?:address|number|nudes|info|ssn)\b/i,
  /\bhere(?:'s|\s+is)\s+(?:his|her|their)\s+(?:home\s+)?(?:address|phone|number|ssn)\b/i,
  /\b(?:kys|kill\s+yourself)\b/i,
  /\bhow\s+to\s+make\s+a\s+(?:bomb|explosive)\b/i,
  // Severe hate slurs
  /\b(?:nigger|faggot|tranny|kike|spic|chink|wetback|raghead)\b/i,
];

function isSpamPattern(body: string, combined: string): boolean {
  // 8+ repeated identical non-whitespace characters
  if (/([^\s])\1{7,}/.test(combined)) {
    return true;
  }
  // >85% uppercase on messages longer than 30 chars
  if (body.length > 30) {
    const letters = body.match(/[a-zA-Z]/g);
    if (letters && letters.length > 0) {
      const upperCount = letters.filter(
        (ch) => ch >= "A" && ch <= "Z"
      ).length;
      if (upperCount / letters.length > 0.85) {
        return true;
      }
    }
  }
  return false;
}

/**
 * 0-token deterministic safety scanner.
 * Keeps raw heartbreak, mild slang, and cursing CLEAN while flagging real risks.
 */
export function scanSubmission(input: {
  recipient: string;
  body: string;
  city: string;
}): { riskTier: "CLEAN" | "FLAGGED"; flagReasons: string[] } {
  const normalizedRecipient = normalizeForScan(input.recipient);
  const normalizedBody = normalizeForScan(input.body);
  const normalizedCity = normalizeForScan(input.city);
  const combined = `${normalizedRecipient} ${normalizedBody} ${normalizedCity}`.trim();

  const reasons = new Set<FlagReason>();

  if (hasPhoneNumber(combined)) {
    reasons.add("PII_PHONE");
  }

  if (PII_EMAIL_OR_HANDLE_PATTERNS.some((re) => re.test(combined))) {
    reasons.add("PII_EMAIL_OR_HANDLE");
  }

  if (PROMPT_INJECTION_PATTERNS.some((re) => re.test(combined))) {
    reasons.add("PROMPT_INJECTION");
  }

  if (SEVERE_SAFETY_PATTERNS.some((re) => re.test(combined))) {
    reasons.add("SEVERE_SAFETY");
  }

  if (isSpamPattern(normalizedBody, combined)) {
    reasons.add("SPAM_PATTERN");
  }

  const flagReasons = Array.from(reasons);
  return {
    riskTier: flagReasons.length > 0 ? "FLAGGED" : "CLEAN",
    flagReasons,
  };
}
