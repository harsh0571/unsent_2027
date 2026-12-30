"use client";

import { formatRelativeTime } from "@/lib/lifecycle";
import type { PulseCardData } from "@/lib/types";

interface PulseCardProps {
  pulse: PulseCardData;
}

const BAR_GRADIENTS = [
  "linear-gradient(90deg, #6366f1 0%, #818cf8 100%)",
  "linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)",
  "linear-gradient(90deg, #8b5cf6 0%, #c084fc 100%)",
  "linear-gradient(90deg, #f43f5e 0%, #fb7185 100%)",
];

export function PulseCard({ pulse }: PulseCardProps) {
  const entries = Array.isArray(pulse.mood_breakdown)
    ? pulse.mood_breakdown.filter(
        (e) => e && typeof e.pct === "number" && e.pct >= 0
      )
    : [];

  return (
    <article
      className="relative flex h-[100dvh] w-full shrink-0 snap-start snap-always flex-col justify-center overflow-hidden px-6"
      style={{
        backgroundColor: "#07070A",
        backgroundImage:
          "radial-gradient(95% 58% at 50% 18%, rgba(99, 102, 241, 0.28) 0%, transparent 62%), radial-gradient(85% 52% at 55% 84%, rgba(245, 158, 11, 0.18) 0%, transparent 60%)",
      }}
      aria-label={`Live Midnight Pulse: ${pulse.headline}`}
    >
      <div
        className="film-grain pointer-events-none absolute inset-0 opacity-[0.06]"
        aria-hidden="true"
      />

      {/* Glowing indigo/amber gradient border */}
      <div className="animate-card-enter relative z-10 rounded-[30px] bg-gradient-to-br from-indigo-400 via-violet-500/70 to-amber-400 p-[1.5px] shadow-[0_0_50px_-10px_rgba(99,102,241,0.5),0_0_40px_-12px_rgba(245,158,11,0.35)]">
        <div className="flex flex-col rounded-[28.5px] bg-[#0a0a10]/94 p-6 backdrop-blur-2xl">
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-gradient-to-r from-indigo-500/25 to-amber-500/20 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber-200">
              ⚡ LIVE MIDNIGHT PULSE
            </span>
            <span className="shrink-0 font-mono text-[10px] text-white/45">
              {pulse.batch_size} texts • {formatRelativeTime(pulse.created_at)}
            </span>
          </div>

          <h2 className="text-2xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-3xl">
            {pulse.headline}
          </h2>

          <p className="mt-3 text-[14.5px] leading-relaxed text-white/75">
            {pulse.summary}
          </p>

          {/* Sleek horizontal percentage bars */}
          {entries.length > 0 ? (
            <div className="mt-6 space-y-3 border-t border-white/[0.08] pt-5">
              {entries.map((entry, idx) => (
                <div key={`${entry.label}-${idx}`} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-white/88">{entry.label}</span>
                    <span className="font-mono text-[11px] tabular-nums text-white/60">
                      {entry.pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(2, entry.pct))}%`,
                        background: BAR_GRADIENTS[idx % BAR_GRADIENTS.length],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
