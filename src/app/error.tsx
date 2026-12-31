"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#07070A] px-6 text-center text-[#f7f7fb]">
      <div
        className="w-full max-w-[380px] rounded-[28px] border border-white/12 bg-white/[0.04] p-8 shadow-2xl shadow-black backdrop-blur-xl"
        style={{
          backgroundImage:
            "radial-gradient(90% 60% at 50% 0%, rgba(124, 58, 237, 0.22) 0%, transparent 65%)",
        }}
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-300">
          UNSENT &apos;27 • HICCUP
        </p>
        <h1 className="mt-3 text-2xl font-bold leading-snug text-white">
          Something tripped at midnight.
        </h1>
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-white/60">
          Your unsent drafts are safe. Give the feed another quick try.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-[13px] font-bold text-[#07070A] transition hover:bg-white/90 active:scale-95"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full border border-white/15 bg-white/[0.06] px-5 text-[13px] font-semibold text-white/85 transition hover:bg-white/[0.12] hover:text-white"
          >
            Back to Feed
          </Link>
        </div>
      </div>
    </main>
  );
}
