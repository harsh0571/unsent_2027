"use client";

import { useState } from "react";
import { formatRelativeTime } from "@/lib/lifecycle";
import { TAG_META, type ReactionType, type UnsentText } from "@/lib/types";

interface TextCardProps {
  text: UnsentText;
  activeReaction: ReactionType | null;
  locked: boolean;
  onReact: (text: UnsentText, choice: ReactionType) => void;
  onShare: (text: UnsentText) => void;
}

export function TextCard({
  text,
  activeReaction,
  locked,
  onReact,
  onShare,
}: TextCardProps) {
  const [popKey, setPopKey] = useState<string | null>(null);
  const meta = TAG_META[text.tag] ?? TAG_META.confession;

  const handleReactClick = (choice: ReactionType) => {
    if (locked) return;
    setPopKey(`${choice}-${Date.now()}`);
    onReact(text, choice);
  };

  return (
    <article
      className="relative flex h-[100dvh] w-full shrink-0 snap-start snap-always flex-col justify-center overflow-hidden px-6"
      style={{
        backgroundColor: "#07070A",
        backgroundImage:
          "radial-gradient(90% 55% at 22% 18%, rgba(139, 92, 246, 0.2) 0%, transparent 62%), radial-gradient(85% 50% at 88% 78%, rgba(245, 158, 11, 0.14) 0%, transparent 60%)",
      }}
      aria-label={`Unsent text to ${text.recipient}`}
    >
      {/* Subtle organic grain */}
      <div
        className="film-grain pointer-events-none absolute inset-0 opacity-[0.055]"
        aria-hidden="true"
      />

      {/* Intimate floating unsent message bubble (leaves breathing room on right for rail) */}
      <div className="animate-card-enter relative z-10 pr-16">
        <div
          className="rounded-[28px] border border-white/12 bg-white/[0.045] p-6 shadow-2xl shadow-black/60 backdrop-blur-2xl"
          style={{
            boxShadow: `0 24px 64px -20px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.08)`,
          }}
        >
          {/* Top recipient badge + category chip */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/12 bg-black/35 px-3 py-1 text-[12px] font-semibold text-white/95">
              <span className="text-white/45">To:</span>
              <span className="truncate" style={{ color: meta.accent }}>
                {text.recipient}
              </span>
            </span>

            <span
              className="shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider"
              style={{
                backgroundColor: meta.accentSoft,
                borderColor: meta.border,
                color: meta.accent,
              }}
            >
              {meta.label}
            </span>
          </div>

          {/* Unsent message body */}
          <blockquote className="m-0 whitespace-pre-wrap break-words text-2xl font-medium leading-snug tracking-[-0.015em] text-white sm:text-3xl">
            {text.body}
          </blockquote>

          {/* Bottom metadata + Draft — Not Sent indicator */}
          <div className="mt-6 flex flex-col gap-1.5 border-t border-white/[0.08] pt-4 text-[11px] text-white/50">
            <div className="flex items-center gap-1.5 truncate font-mono">
              <span aria-hidden="true">📍</span>
              <span className="truncate">{text.city}</span>
              <span className="text-white/25" aria-hidden="true">
                •
              </span>
              <span className="shrink-0 tabular-nums">
                {text.isShadow ? "just now" : formatRelativeTime(text.created_at)}
              </span>
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/38">
              {text.isShadow ? "Draft — Not Sent · Sending to capsule" : "Draft — Not Sent"}
            </div>
          </div>
        </div>
      </div>

      {/* TikTok-style right-side thumb-reachable action rail */}
      <aside
        className="absolute right-3.5 bottom-28 z-20 flex flex-col items-center gap-4"
        aria-label="Message actions"
      >
        <button
          type="button"
          disabled={locked}
          aria-pressed={activeReaction === "like"}
          aria-label="Felt That"
          onClick={() => handleReactClick("like")}
          className="group flex flex-col items-center gap-1 disabled:opacity-50"
        >
          <span
            key={popKey?.startsWith("like") ? popKey : "like-idle"}
            className={`flex h-12 w-12 items-center justify-center rounded-full border text-xl backdrop-blur-xl transition-all duration-200 active:scale-90 ${
              popKey?.startsWith("like") ? "animate-react-pop" : ""
            } ${
              activeReaction === "like"
                ? "border-rose-300/60 bg-gradient-to-br from-rose-500/35 to-amber-500/30 shadow-lg shadow-rose-500/30"
                : "border-white/15 bg-[#0d0d14]/75 hover:border-white/30 hover:bg-white/12"
            }`}
            aria-hidden="true"
          >
            🫂
          </span>
          <span className="text-[10px] font-semibold tracking-tight text-white/80">
            Felt That
          </span>
          <span className="font-mono text-[10px] tabular-nums text-white/55">
            {text.likes}
          </span>
        </button>

        <button
          type="button"
          disabled={locked}
          aria-pressed={activeReaction === "dislike"}
          aria-label="Keep Drafted"
          onClick={() => handleReactClick("dislike")}
          className="group flex flex-col items-center gap-1 disabled:opacity-50"
        >
          <span
            key={popKey?.startsWith("dislike") ? popKey : "dislike-idle"}
            className={`flex h-12 w-12 items-center justify-center rounded-full border text-xl backdrop-blur-xl transition-all duration-200 active:scale-90 ${
              popKey?.startsWith("dislike") ? "animate-react-pop" : ""
            } ${
              activeReaction === "dislike"
                ? "border-indigo-300/55 bg-gradient-to-br from-slate-500/40 to-indigo-500/35 shadow-lg shadow-indigo-500/25"
                : "border-white/15 bg-[#0d0d14]/75 hover:border-white/30 hover:bg-white/12"
            }`}
            aria-hidden="true"
          >
            🚫
          </span>
          <span className="max-w-[60px] text-center text-[10px] font-semibold leading-tight tracking-tight text-white/75">
            Keep Drafted
          </span>
          <span className="font-mono text-[10px] tabular-nums text-white/55">
            {text.dislikes}
          </span>
        </button>

        <button
          type="button"
          aria-label="Open Story Card share preview"
          onClick={() => onShare(text)}
          className="group flex flex-col items-center gap-1"
        >
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#0d0d14]/75 text-xl backdrop-blur-xl transition hover:border-white/30 hover:bg-white/12 active:scale-90"
            aria-hidden="true"
          >
            📤
          </span>
          <span className="text-[10px] font-semibold tracking-tight text-white/75">
            Story Card
          </span>
        </button>
      </aside>
    </article>
  );
}
