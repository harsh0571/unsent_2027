"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, X } from "lucide-react";
import type { UnsentText } from "@/lib/types";

interface ShareModalProps {
  text: UnsentText | null;
  onClose: () => void;
}

export function ShareModal({ text, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    if (!text) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [text, onClose]);

  const ogPath = useMemo(() => {
    if (!text) return "";
    const params = new URLSearchParams({
      to: text.recipient,
      body: text.body,
      city: text.city,
      likes: String(text.likes),
    });
    return `/api/og?${params.toString()}`;
  }, [text]);

  const shareUrl = useMemo(() => {
    if (!text || typeof window === "undefined") return "";
    return text.isShadow
      ? window.location.origin
      : `${window.location.origin}/m/${text.id}`;
  }, [text]);

  if (!text) return null;

  const handleDownload = async () => {
    setDownloading(true);
    setStatusNote(null);
    try {
      const res = await fetch(ogPath);
      if (!res.ok) throw new Error("Failed rendering story card");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `unsent-2027-${text.isShadow ? "draft" : text.id.slice(0, 8)}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setStatusNote("Story Card saved.");
    } catch {
      setStatusNote("Could not download image right now.");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusNote("Could not copy link.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[94dvh] w-full max-w-[390px] flex-col overflow-hidden rounded-[28px] border border-white/12 bg-[#0a0a10] p-5 shadow-2xl shadow-black">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2
              id="share-modal-title"
              className="text-[15px] font-semibold text-white"
            >
              Story Card
            </h2>
            <p className="font-mono text-[10px] uppercase tracking-wider text-white/45">
              1080 × 1920 · IG Story / WhatsApp Status
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/75 hover:bg-white/[0.12] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mx-auto aspect-[9/16] w-full max-w-[235px] overflow-hidden rounded-2xl border border-white/12 bg-[#09090B] shadow-xl shadow-black/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ogPath}
            alt={`9:16 story card for unsent text to ${text.recipient}`}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-white px-3 text-[13px] font-bold text-[#07070A] transition hover:bg-white/90 disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {downloading ? "Saving…" : "Download Image"}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 text-[13px] font-semibold text-white transition hover:bg-white/[0.14]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy Link
              </>
            )}
          </button>
        </div>

        {statusNote ? (
          <p className="mt-2.5 text-center text-[11px] text-white/60">
            {statusNote}
          </p>
        ) : null}
      </div>
    </div>
  );
}
