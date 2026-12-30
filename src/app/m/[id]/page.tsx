import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, MapPin } from "lucide-react";
import { getTextById } from "@/lib/feed-service";
import { formatRelativeTime } from "@/lib/lifecycle";
import { TAG_META } from "@/lib/types";
import { uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function buildOgUrl(params: {
  recipient: string;
  body: string;
  city: string;
  likes: number;
}): string {
  const sp = new URLSearchParams({
    to: params.recipient,
    body: params.body,
    city: params.city,
    likes: String(params.likes),
  });
  return `/api/og?${sp.toString()}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return { title: "Not found — Unsent 2027" };
  }

  const text = await getTextById(id);
  if (!text) {
    return { title: "Not found — Unsent 2027" };
  }

  const ogUrl = buildOgUrl(text);
  const snippet = text.body.length > 140 ? `${text.body.slice(0, 137)}…` : text.body;

  return {
    title: `To ${text.recipient} — Unsent 2027`,
    description: `"${snippet}"`,
    openGraph: {
      title: `To ${text.recipient} · Unsent 2027`,
      description: snippet,
      images: [ogUrl],
    },
    twitter: {
      card: "summary_large_image",
      title: `To ${text.recipient} · Unsent 2027`,
      description: snippet,
      images: [ogUrl],
    },
  };
}

export default async function MessagePermalinkPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const text = await getTextById(id);
  if (!text) {
    notFound();
  }

  const meta = TAG_META[text.tag] ?? TAG_META.confession;
  const ogUrl = buildOgUrl(text);

  return (
    <main
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-5 py-12"
      style={{ background: meta.bg }}
    >
      <div
        className="film-grain pointer-events-none fixed inset-0 opacity-[0.06]"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[440px]">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/40 px-3.5 py-2 text-[12px] font-medium text-white/80 backdrop-blur-md transition hover:border-white/25 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to feed
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
            Unsent 2027
          </span>
        </div>

        <article
          className="rounded-[28px] border bg-white/[0.04] p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-8"
          style={{ borderColor: meta.border }}
        >
          <div className="mb-6 flex items-start justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
                To
              </div>
              <p
                className="mt-0.5 text-[16px] font-semibold"
                style={{ color: meta.accent }}
              >
                {text.recipient}
              </p>
            </div>
            <span
              className="rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider"
              style={{
                backgroundColor: meta.accentSoft,
                borderColor: meta.border,
                color: meta.accent,
              }}
            >
              {meta.label}
            </span>
          </div>

          <blockquote className="m-0 whitespace-pre-wrap break-words font-serif text-[clamp(1.75rem,6vw,2.6rem)] leading-[1.18] text-[#f7f7f9]">
            {text.body}
          </blockquote>

          <div className="mt-8 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-4 font-mono text-[11px] text-white/50">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              {text.city}
            </span>
            <span className="shrink-0 tabular-nums">
              🫂 {text.likes} · 🚫 {text.dislikes} · {formatRelativeTime(text.created_at)}
            </span>
          </div>
        </article>

        <div className="mt-5 flex gap-2.5">
          <a
            href={ogUrl}
            download={`unsent-2027-${text.id.slice(0, 8)}.png`}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 text-[13px] font-bold text-[#09090B] transition hover:bg-white/90"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Save 9:16 Card
          </a>
          <Link
            href="/"
            className="flex min-h-[48px] flex-1 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] px-4 text-[13px] font-semibold text-white transition hover:bg-white/[0.12]"
          >
            Swipe all drafts
          </Link>
        </div>
      </div>
    </main>
  );
}
