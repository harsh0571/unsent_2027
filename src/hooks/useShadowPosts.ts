"use client";

import { useCallback, useEffect, useState } from "react";
import type { UnsentText } from "@/lib/types";

export const MY_POSTS_STORAGE_KEY = "unsent_my_posts_v1";

function readStoredPosts(): UnsentText[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MY_POSTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is UnsentText =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as UnsentText).client_id === "string" &&
        typeof (item as UnsentText).body === "string"
    );
  } catch {
    return [];
  }
}

function writeStoredPosts(posts: UnsentText[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      MY_POSTS_STORAGE_KEY,
      JSON.stringify(posts.slice(0, 30))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function useShadowPosts(publishedTexts: UnsentText[]) {
  const [shadowPosts, setShadowPosts] = useState<UnsentText[]>([]);

  useEffect(() => {
    setShadowPosts(readStoredPosts());
  }, []);

  // Reconcile once server feed contains matching client_id
  useEffect(() => {
    if (publishedTexts.length === 0) return;
    const serverIds = new Set(publishedTexts.map((t) => t.client_id));
    setShadowPosts((prev) => {
      const filtered = prev.filter((p) => !serverIds.has(p.client_id));
      if (filtered.length !== prev.length) {
        writeStoredPosts(filtered);
      }
      return filtered;
    });
  }, [publishedTexts]);

  const addShadowPost = useCallback((post: UnsentText) => {
    setShadowPosts((prev) => {
      const next = [
        post,
        ...prev.filter((item) => item.client_id !== post.client_id),
      ].slice(0, 30);
      writeStoredPosts(next);
      return next;
    });
  }, []);

  const removeShadowPost = useCallback((clientId: string) => {
    setShadowPosts((prev) => {
      const next = prev.filter((item) => item.client_id !== clientId);
      writeStoredPosts(next);
      return next;
    });
  }, []);

  const adjustShadowCounts = useCallback(
    (id: string, likeDelta: number, dislikeDelta: number) => {
      setShadowPosts((prev) => {
        const next = prev.map((item) =>
          item.id === id
            ? {
                ...item,
                likes: Math.max(0, item.likes + likeDelta),
                dislikes: Math.max(0, item.dislikes + dislikeDelta),
              }
            : item
        );
        writeStoredPosts(next);
        return next;
      });
    },
    []
  );

  return { shadowPosts, addShadowPost, removeShadowPost, adjustShadowCounts };
}
