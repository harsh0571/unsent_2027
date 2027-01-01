"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Send, X } from "lucide-react";
import { TAGS, TAG_META, type TextTag, type UnsentText } from "@/lib/types";
import { BODY_MAX, CITY_MAX, RECIPIENT_MAX } from "@/lib/validation";

interface ComposeDrawerProps {
  open: boolean;
  onClose: () => void;
  onTyping: () => void;
  onOptimisticSubmit: (
    shadowPost: UnsentText,
    payload: {
      client_id: string;
      recipient: string;
      body: string;
      city: string;
      tag: TextTag;
    }
  ) => void;
}

function generateClientUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function ComposeDrawer({
  open,
  onClose,
  onTyping,
  onOptimisticSubmit,
}: ComposeDrawerProps) {
  const [recipient, setRecipient] = useState("");
  const [body, setBody] = useState("");
  const [city, setCity] = useState("");
  const [tag, setTag] = useState<TextTag>("confession");
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const recipientRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      const active = document.activeElement;
      if (dialogRef.current && active && dialogRef.current.contains(active)) {
        return;
      }
      recipientRef.current?.focus();
    }, 80);
    return () => {
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  if (!open) return null;

  const remaining = BODY_MAX - body.length;
  const canSubmit =
    recipient.trim().length >= 1 &&
    body.trim().length >= 3 &&
    body.length <= BODY_MAX;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      setError("Add who it's for and at least 3 characters.");
      return;
    }

    const client_id = generateClientUuid();
    const cleanRecipient = recipient.trim();
    const cleanBody = body.trim();
    const cleanCity = city.trim() || "Somewhere Awake";

    const shadowPost: UnsentText = {
      id: `shadow:${client_id}`,
      client_id,
      recipient: cleanRecipient,
      body: cleanBody,
      city: cleanCity,
      tag,
      likes: 0,
      dislikes: 0,
      created_at: new Date().toISOString(),
      isShadow: true,
    };

    // Reset form immediately; parent persists to localStorage, prepends, closes drawer, and posts in background
    setRecipient("");
    setBody("");
    setCity("");
    setError(null);

    onOptimisticSubmit(shadowPost, {
      client_id,
      recipient: cleanRecipient,
      body: cleanBody,
      city: city.trim(),
      tag,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compose-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="relative max-h-[92dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[30px] border border-white/12 bg-[#0a0a10] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl shadow-black/90 sm:rounded-[30px] sm:p-6"
        style={{
          backgroundImage:
            "radial-gradient(100% 60% at 50% 0%, rgba(139, 92, 246, 0.18) 0%, transparent 65%), radial-gradient(80% 50% at 90% 100%, rgba(245, 158, 11, 0.1) 0%, transparent 60%)",
        }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15 sm:hidden" />

        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2
              id="compose-title"
              className="text-xl font-bold tracking-tight text-white"
            >
              Drop an Unsent Text
            </h2>
            <p className="mt-1 text-[12px] text-white/55">
              Zero login · appears instantly for you, joins the live feed in ~5 min.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close compose drawer"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/75 transition hover:bg-white/[0.12] hover:text-white"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="compose-recipient"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-white/55"
              >
                To
              </label>
              <input
                ref={recipientRef}
                id="compose-recipient"
                type="text"
                maxLength={RECIPIENT_MAX}
                value={recipient}
                onChange={(e) => {
                  setRecipient(e.target.value);
                  onTyping();
                }}
                placeholder="Mom, My Ex, 2026 Me…"
                className="w-full rounded-2xl border border-white/12 bg-black/45 px-4 py-3 text-[14px] text-white placeholder:text-white/30 focus:border-violet-400/60 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="compose-city"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-white/55"
              >
                City (optional)
              </label>
              <input
                id="compose-city"
                type="text"
                maxLength={CITY_MAX}
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  onTyping();
                }}
                placeholder="Somewhere Awake"
                className="w-full rounded-2xl border border-white/12 bg-black/45 px-4 py-3 text-[14px] text-white placeholder:text-white/30 focus:border-violet-400/60 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="compose-body"
                className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/55"
              >
                Your unsent text
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  remaining < 25 ? "text-amber-300" : "text-white/40"
                }`}
              >
                {remaining}
              </span>
            </div>
            <textarea
              id="compose-body"
              rows={4}
              maxLength={BODY_MAX}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                onTyping();
              }}
              placeholder="Write what you're not hitting send on before midnight."
              className="w-full resize-none rounded-2xl border border-white/12 bg-black/45 px-4 py-3.5 text-[15px] leading-[1.55] text-white placeholder:text-white/30 focus:border-violet-400/60 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/55">
              Category
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TAGS.map((t) => {
                const selected = tag === t;
                const info = TAG_META[t];
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTag(t)}
                    className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition ${
                      selected
                        ? "border-white/35 bg-white/15 text-white"
                        : "border-white/10 bg-black/30 text-white/60 hover:border-white/20 hover:text-white/90"
                    }`}
                  >
                    <span
                      className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
                      style={{ backgroundColor: info.color }}
                      aria-hidden="true"
                    />
                    {info.label}
                  </button>
                );
              })}
            </div>
          </div>

          {error ? (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-400/30 bg-rose-950/40 px-3.5 py-3 text-[13px] text-rose-100">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-300"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={!canSubmit}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-[14px] font-bold text-[#07070A] shadow-xl shadow-black/40 transition hover:bg-white/90 active:scale-[0.985] disabled:cursor-not-allowed disabled:bg-white/25 disabled:text-white/50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Drop It Into 2026
          </button>
        </form>
      </div>
    </div>
  );
}
