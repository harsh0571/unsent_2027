"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { ComposeDrawer } from "@/components/ComposeDrawer";
import { PresencePill } from "@/components/PresencePill";
import { PulseCard } from "@/components/PulseCard";
import { ShareModal } from "@/components/ShareModal";
import { TextCard } from "@/components/TextCard";
import { usePresence, type PresenceStatus } from "@/hooks/usePresence";
import { useReactions } from "@/hooks/useReactions";
import { useShadowPosts } from "@/hooks/useShadowPosts";
import { formatTimeRemaining } from "@/lib/lifecycle";
import {
  TAG_META,
  type FeedItem,
  type FeedResponse,
  type ReactionType,
  type TextTag,
  type UnsentText,
} from "@/lib/types";

interface FeedShellProps {
  initialFeed: FeedResponse;
}

const FILTER_CATEGORIES: Array<{ key: TextTag | "all"; label: string }> = [
  { key: "all", label: "All" },
  { key: "family", label: "Family" },
  { key: "heartbreak", label: "Heartbreak" },
  { key: "career", label: "Career" },
  { key: "chaos", label: "Chaos" },
  { key: "midnight", label: "Midnight" },
];

const WRITING_IDLE_MS = 10_000;

export function FeedShell({ initialFeed }: FeedShellProps) {
  const [items, setItems] = useState<FeedItem[]>(initialFeed.items);
  const [source, setSource] = useState<FeedResponse["source"]>(initialFeed.source);
  const [locked, setLocked] = useState(initialFeed.locked);
  const [activeTag, setActiveTag] = useState<TextTag | "all">("all");
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<UnsentText | null>(null);
  const [presenceStatus, setPresenceStatus] = useState<PresenceStatus>("reading");

  const feedRef = useRef<HTMLDivElement | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const isFirstFilterRender = useRef(true);

  const lockAtIso = useMemo(
    () => new Date(initialFeed.lockAt).toISOString(),
    [initialFeed.lockAt]
  );

  const [countdown, setCountdown] = useState<string>(() =>
    locked ? "" : formatTimeRemaining(lockAtIso)
  );

  useEffect(() => {
    if (locked) {
      setCountdown("");
      return;
    }
    const tick = () => {
      const remaining = formatTimeRemaining(lockAtIso);
      setCountdown(remaining);
      if (remaining === "Locked") {
        setLocked(true);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lockAtIso, locked]);

  // Clear idle writing timer on unmount or drawer close
  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!composeOpen) {
      clearIdleTimer();
      setPresenceStatus("reading");
    }
  }, [composeOpen, clearIdleTimer]);

  useEffect(() => {
    return () => clearIdleTimer();
  }, [clearIdleTimer]);

  const handleCloseCompose = useCallback(() => {
    setComposeOpen(false);
  }, []);

  // Trigger "writing" status when user types inside ComposeDrawer, auto-revert after 10s idle
  const handleTyping = useCallback(() => {
    setPresenceStatus("writing");
    clearIdleTimer();
    idleTimerRef.current = window.setTimeout(() => {
      setPresenceStatus("reading");
    }, WRITING_IDLE_MS);
  }, [clearIdleTimer]);

  const presence = usePresence(presenceStatus, locked);
  const { reactions, setLocalReaction } = useReactions();

  const publishedTexts = useMemo(
    () =>
      items
        .filter((it): it is { type: "text"; data: UnsentText } => it.type === "text")
        .map((it) => it.data),
    [items]
  );

  const { shadowPosts, addShadowPost, adjustShadowCounts } =
    useShadowPosts(publishedTexts);

  // Merge localStorage posts (`unsent_my_posts_v1`) filtering out any client_id already in server feed
  const displayItems = useMemo<FeedItem[]>(() => {
    const serverClientIds = new Set(publishedTexts.map((t) => t.client_id));
    const localOnly = shadowPosts.filter(
      (s) =>
        (activeTag === "all" || s.tag === activeTag) &&
        !serverClientIds.has(s.client_id)
    );
    const localItems: FeedItem[] = localOnly.map((s) => ({
      type: "text",
      data: s,
    }));
    return [...localItems, ...items];
  }, [shadowPosts, publishedTexts, items, activeTag]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const refreshFeed = useCallback(
    async (tag: TextTag | "all") => {
      setRefreshing(true);
      try {
        const params = new URLSearchParams({ tag, limit: "40" });
        const res = await fetch(`/api/feed?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed loading feed");
        const data = (await res.json()) as FeedResponse;
        setSource(data.source);
        setLocked(data.locked);
        setItems(data.items);
        if (feedRef.current) {
          feedRef.current.scrollTo({ top: 0, behavior: "smooth" });
        }
      } catch {
        showToast("Couldn't refresh feed right now.");
      } finally {
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (isFirstFilterRender.current) {
      isFirstFilterRender.current = false;
      return;
    }
    void refreshFeed(activeTag);
  }, [activeTag, refreshFeed]);

  // Desktop keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (composeOpen || shareTarget) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const container = feedRef.current;
      if (!container) return;

      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        container.scrollBy({ top: container.clientHeight, behavior: "smooth" });
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        container.scrollBy({ top: -container.clientHeight, behavior: "smooth" });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [composeOpen, shareTarget]);

  const sendReactionDelta = async (
    textId: string,
    type: ReactionType,
    delta: 1 | -1
  ) => {
    const res = await fetch("/api/react", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ textId, type, delta }),
    });
    if (res.status === 410) {
      setLocked(true);
      showToast("Capsule is permanently locked.");
      throw new Error("locked");
    }
    if (!res.ok) {
      throw new Error("reaction failed");
    }
  };

  const handleReact = useCallback(
    async (text: UnsentText, choice: ReactionType) => {
      const previous = reactions[text.id] ?? null;
      const next: ReactionType | null = previous === choice ? null : choice;

      const ops: Array<{ type: ReactionType; delta: 1 | -1 }> = [];
      if (previous) ops.push({ type: previous, delta: -1 });
      if (next) ops.push({ type: next, delta: 1 });

      const likeDelta =
        (next === "like" ? 1 : 0) - (previous === "like" ? 1 : 0);
      const dislikeDelta =
        (next === "dislike" ? 1 : 0) - (previous === "dislike" ? 1 : 0);

      setLocalReaction(text.id, next);
      if (text.isShadow) {
        adjustShadowCounts(text.id, likeDelta, dislikeDelta);
      } else {
        setItems((prev) =>
          prev.map((item) => {
            if (item.type !== "text" || item.data.id !== text.id) return item;
            return {
              type: "text",
              data: {
                ...item.data,
                likes: Math.max(0, item.data.likes + likeDelta),
                dislikes: Math.max(0, item.data.dislikes + dislikeDelta),
              },
            };
          })
        );
      }

      // Still send shadow post ID safely (API returns 200 without touching Redis)
      try {
        for (const op of ops) {
          await sendReactionDelta(text.id, op.type, op.delta);
        }
      } catch {
        setLocalReaction(text.id, previous);
        if (text.isShadow) {
          adjustShadowCounts(text.id, -likeDelta, -dislikeDelta);
        } else {
          setItems((prev) =>
            prev.map((item) => {
              if (item.type !== "text" || item.data.id !== text.id) return item;
              return {
                type: "text",
                data: {
                  ...item.data,
                  likes: Math.max(0, item.data.likes - likeDelta),
                  dislikes: Math.max(0, item.data.dislikes - dislikeDelta),
                },
              };
            })
          );
        }
      }
    },
    [reactions, setLocalReaction, adjustShadowCounts, showToast]
  );

  const handleOptimisticSubmit = useCallback(
    (
      shadowPost: UnsentText,
      payload: {
        client_id: string;
        recipient: string;
        body: string;
        city: string;
        tag: TextTag;
      }
    ) => {
      // 1. Save to localStorage (`unsent_my_posts_v1`) and immediately prepend to feed
      addShadowPost(shadowPost);
      // 2. Close drawer & reset presence
      setComposeOpen(false);
      // 3. Ensure user sees their new post at the top right away
      if (activeTag !== "all" && activeTag !== shadowPost.tag) {
        setActiveTag("all");
      }
      window.requestAnimationFrame(() => {
        feedRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      });

      // 4. Fire POST /api/submit in the background
      void fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then(async (res) => {
          if (res.status === 410) {
            setLocked(true);
            showToast("Capsule is permanently locked.");
            return;
          }
          if (!res.ok) {
            const errBody = (await res.json().catch(() => null)) as {
              error?: string;
            } | null;
            if (errBody?.error) {
              showToast(errBody.error);
            }
          }
        })
        .catch(() => {
          showToast("Saved locally — couldn't reach the server right now.");
        });
    },
    [addShadowPost, activeTag, showToast]
  );

  return (
    <div className="min-h-[100dvh] w-full bg-[#07070A]">
      {/* Centered mobile phone frame on desktop, edge-to-edge on mobile */}
      <main className="relative mx-auto h-[100dvh] w-full max-w-[460px] overflow-hidden bg-[#07070A] sm:border-x sm:border-white/[0.08] sm:shadow-2xl sm:shadow-black">
        {/* Fixed Top Floating Header inside phone container */}
        <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-col gap-2 bg-gradient-to-b from-[#07070A]/90 via-[#07070A]/60 to-transparent px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-4">
          {/* Row 1: Wordmark + Countdown / Archive badge */}
          <div className="pointer-events-auto flex items-center justify-between gap-2">
            <span className="font-mono text-[13px] font-bold tracking-[0.2em] text-white">
              UNSENT &apos;27
            </span>

            <div className="flex items-center gap-1.5">
              {locked ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/25 bg-[#120f0a]/85 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-200 backdrop-blur-md">
                  🔒 Time Capsule Archive
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0d0d14]/80 px-2.5 py-1 font-mono text-[10px] font-medium tabular-nums text-white/75 backdrop-blur-md">
                  ⏳ {countdown || "Active"}
                </span>
              )}

              <button
                type="button"
                onClick={() => void refreshFeed(activeTag)}
                disabled={refreshing}
                aria-label="Refresh feed"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#0d0d14]/80 text-white/60 backdrop-blur-md transition hover:text-white disabled:opacity-40"
              >
                <RefreshCw
                  className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Row 2: PresencePill + horizontal scrollable category filter chips */}
          <div className="no-scrollbar pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <PresencePill presence={presence} />

            {FILTER_CATEGORIES.map((cat) => {
              const selected = activeTag === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setActiveTag(cat.key)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition ${
                    selected
                      ? "border-violet-300/45 bg-violet-500/25 text-white"
                      : "border-white/10 bg-[#0d0d14]/75 text-white/60 hover:text-white"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Vertical scroll-snap feed */}
        <div
          ref={feedRef}
          className="no-scrollbar h-[100dvh] w-full snap-y snap-mandatory overflow-y-scroll scroll-smooth"
        >
          {displayItems.length === 0 ? (
            <section className="flex h-[100dvh] w-full snap-start snap-always flex-col items-center justify-center px-6 text-center">
              <div className="w-full rounded-[28px] border border-white/10 bg-white/[0.035] p-7 backdrop-blur-xl">
                <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-violet-300">
                  UNSENT &apos;27
                </div>
                <h1 className="mt-3 text-2xl font-bold leading-snug text-white">
                  {source === "unconfigured"
                    ? "Connect your capsule backend"
                    : activeTag !== "all"
                      ? `No ${TAG_META[activeTag].label.toLowerCase()} texts yet`
                      : locked && source === "archive"
                        ? "Archive file not found yet"
                        : "The first unsent text is yours"}
                </h1>
                <p className="mt-2.5 text-[13px] leading-relaxed text-white/60">
                  {source === "unconfigured"
                    ? "Add your Supabase and Upstash Redis credentials in .env.local and run supabase/schema.sql."
                    : activeTag !== "all"
                      ? "Drop the first note here or switch back to All."
                      : locked && source === "archive"
                        ? "Run npm run freeze to export public/capsule-2027.json before enabling static archive mode."
                        : "Anonymous, zero-login, sealed at midnight. Say what you couldn't send in 2026."}
                </p>
                {activeTag !== "all" ? (
                  <button
                    type="button"
                    onClick={() => setActiveTag("all")}
                    className="mt-5 min-h-[42px] w-full rounded-full border border-white/15 bg-white/[0.08] px-4 text-[13px] font-semibold text-white hover:bg-white/[0.12]"
                  >
                    Show all categories
                  </button>
                ) : null}
              </div>
            </section>
          ) : (
            <>
              {displayItems.map((item) =>
                item.type === "pulse" ? (
                  <PulseCard key={`pulse-${item.data.id}`} pulse={item.data} />
                ) : (
                  <TextCard
                    key={`text-${item.data.client_id}`}
                    text={item.data}
                    activeReaction={reactions[item.data.id] ?? null}
                    locked={locked}
                    onReact={handleReact}
                    onShare={(t) => setShareTarget(t)}
                  />
                )
              )}

              <section className="flex h-[58dvh] w-full snap-start flex-col items-center justify-center px-6 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                  End of feed
                </p>
                <p className="mt-2 font-serif text-[30px] leading-tight text-white/90">
                  Some messages stay drafts.
                </p>
              </section>
            </>
          )}
        </div>

        {/* Center-bottom Floating Action Button (hidden when locked) */}
        {!locked ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center pb-[max(1.1rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              className="pointer-events-auto inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/20 bg-white px-5 text-[13px] font-bold text-[#07070A] shadow-[0_12px_36px_rgba(0,0,0,0.7)] transition hover:bg-white/92 active:scale-95"
            >
              ✍️ Drop an Unsent Text
            </button>
          </div>
        ) : null}

        {/* Subtle transient toast */}
        {toast ? (
          <div
            role="status"
            className="pointer-events-none absolute inset-x-4 bottom-20 z-40 flex justify-center"
          >
            <div className="max-w-[380px] rounded-full border border-white/15 bg-[#12121b]/95 px-4 py-2 text-center text-[12px] font-medium text-white shadow-xl backdrop-blur-md">
              {toast}
            </div>
          </div>
        ) : null}

        <ComposeDrawer
          open={composeOpen}
          onClose={handleCloseCompose}
          onTyping={handleTyping}
          onOptimisticSubmit={handleOptimisticSubmit}
        />

        <ShareModal text={shareTarget} onClose={() => setShareTarget(null)} />
      </main>
    </div>
  );
}
