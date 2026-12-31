import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#07070A] px-6 text-center text-[#f7f7fb]">
      <div
        className="w-full max-w-[380px] rounded-[28px] border border-white/12 bg-white/[0.04] p-8 shadow-2xl shadow-black backdrop-blur-xl"
        style={{
          backgroundImage:
            "radial-gradient(90% 60% at 50% 0%, rgba(124, 58, 237, 0.22) 0%, transparent 65%)",
        }}
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-violet-300">
          404 • UNSENT &apos;27
        </p>
        <h1 className="mt-3 font-serif text-[36px] leading-[1.08] text-white">
          This draft was never sent.
        </h1>
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-white/60">
          It may have been removed or never existed in this capsule.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-white px-5 text-[13px] font-bold text-[#07070A] transition hover:bg-white/90"
        >
          Back to Feed
        </Link>
      </div>
    </main>
  );
}
