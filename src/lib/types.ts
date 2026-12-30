export const TAGS = [
  "confession",
  "family",
  "heartbreak",
  "career",
  "chaos",
  "midnight",
] as const;

export type TextTag = (typeof TAGS)[number];

export const TAG_META: Record<
  TextTag,
  {
    label: string;
    color: string;
    bg: string;
    accent: string;
    accentSoft: string;
    border: string;
  }
> = {
  confession: {
    label: "Confession",
    color: "#a5b4fc",
    bg: "radial-gradient(120% 80% at 50% 0%, rgba(99, 102, 241, 0.24) 0%, rgba(9, 9, 11, 1) 62%)",
    accent: "#a5b4fc",
    accentSoft: "rgba(99, 102, 241, 0.16)",
    border: "rgba(165, 180, 252, 0.24)",
  },
  family: {
    label: "Family",
    color: "#fcd34d",
    bg: "radial-gradient(120% 80% at 50% 0%, rgba(245, 158, 11, 0.22) 0%, rgba(9, 9, 11, 1) 62%)",
    accent: "#fcd34d",
    accentSoft: "rgba(245, 158, 11, 0.16)",
    border: "rgba(252, 211, 77, 0.24)",
  },
  heartbreak: {
    label: "Heartbreak",
    color: "#fda4af",
    bg: "radial-gradient(120% 80% at 50% 0%, rgba(244, 63, 94, 0.24) 0%, rgba(9, 9, 11, 1) 62%)",
    accent: "#fda4af",
    accentSoft: "rgba(244, 63, 94, 0.16)",
    border: "rgba(253, 164, 175, 0.24)",
  },
  career: {
    label: "Career",
    color: "#6ee7b7",
    bg: "radial-gradient(120% 80% at 50% 0%, rgba(16, 185, 129, 0.2) 0%, rgba(9, 9, 11, 1) 62%)",
    accent: "#6ee7b7",
    accentSoft: "rgba(16, 185, 129, 0.15)",
    border: "rgba(110, 231, 183, 0.22)",
  },
  chaos: {
    label: "Chaos",
    color: "#d8b4fe",
    bg: "radial-gradient(120% 80% at 50% 0%, rgba(168, 85, 247, 0.24) 0%, rgba(9, 9, 11, 1) 62%)",
    accent: "#d8b4fe",
    accentSoft: "rgba(168, 85, 247, 0.16)",
    border: "rgba(216, 180, 254, 0.24)",
  },
  midnight: {
    label: "Midnight",
    color: "#cbd5e1",
    bg: "radial-gradient(120% 80% at 50% 0%, rgba(148, 163, 184, 0.2) 0%, rgba(9, 9, 11, 1) 62%)",
    accent: "#cbd5e1",
    accentSoft: "rgba(148, 163, 184, 0.15)",
    border: "rgba(203, 213, 225, 0.22)",
  },
};

export type ReactionType = "like" | "dislike";

export interface UnsentText {
  id: string;
  client_id: string;
  recipient: string;
  body: string;
  city: string;
  tag: TextTag;
  likes: number;
  dislikes: number;
  created_at: string;
  /** True only for localStorage optimistic shadow posts not yet flushed to Postgres */
  isShadow?: boolean;
}

export interface MoodBreakdownEntry {
  label: string;
  pct: number;
}

export interface PulseCardData {
  id: string;
  headline: string;
  summary: string;
  mood_breakdown: MoodBreakdownEntry[];
  batch_size: number;
  created_at: string;
}

export type FeedItem =
  | { type: "text"; data: UnsentText }
  | { type: "pulse"; data: PulseCardData };

export interface FeedResponse {
  items: FeedItem[];
  locked: boolean;
  lockAt: number;
  totalCount: number;
  source?: "live" | "archive" | "unconfigured";
}

export interface QueuedSubmission {
  client_id: string;
  recipient: string;
  body: string;
  city: string;
  tag: TextTag;
  riskTier: "CLEAN" | "FLAGGED";
  flagReasons: string[];
  submittedAt: string;
}

export interface CapsuleArchive {
  frozenAt: string;
  stats: {
    totalTexts: number;
    totalReactions: number;
    topCity: string;
  };
  items: FeedItem[];
}
