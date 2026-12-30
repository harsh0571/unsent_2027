"use client";

import type { PresenceSnapshot } from "@/hooks/usePresence";

interface PresencePillProps {
  presence: PresenceSnapshot;
}

export function PresencePill({ presence }: PresencePillProps) {
  if (presence.connection === "locked") {
    return null;
  }

  return (
    <div
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-[#0d0d14]/80 px-2.5 py-1 text-[11px] font-medium text-white/90 shadow-md shadow-black/40 backdrop-blur-md"
      aria-live="polite"
    >
      {presence.connection === "connected" ? (
        <>
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className="animate-live-dot absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="tabular-nums whitespace-nowrap">
            {presence.reading} reading
          </span>
          <span className="text-white/30" aria-hidden="true">
            •
          </span>
          <span className="tabular-nums whitespace-nowrap text-white/80">
            ✍️ {presence.writing} writing
          </span>
        </>
      ) : presence.connection === "connecting" ? (
        <>
          <span className="h-1.5 w-1.5 rounded-full bg-white/40" aria-hidden="true" />
          <span className="whitespace-nowrap text-white/60">Syncing live…</span>
        </>
      ) : (
        <>
          <span className="h-1.5 w-1.5 rounded-full bg-white/25" aria-hidden="true" />
          <span className="whitespace-nowrap text-white/55">Offline</span>
        </>
      )}
    </div>
  );
}
