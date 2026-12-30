import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#060609] px-6 text-center">
      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
        404 · Unsent 2027
      </p>
      <h1 className="mt-3 font-serif text-[40px] leading-none text-white">
        This draft was never sent.
      </h1>
      <p className="mt-3 max-w-[320px] text-[14px] text-white/60">
        It may have been removed or never existed in this capsule.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-[#07070b] hover:bg-white/90"
      >
        Return to the feed
      </Link>
    </main>
  );
}
