"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactionType } from "@/lib/types";

const STORAGE_KEY = "unsent2027:reactions:v2";

type ReactionMap = Record<string, ReactionType>;

function readReactions(): ReactionMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as ReactionMap;
  } catch {
    return {};
  }
}

function writeReactions(map: ReactionMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function useReactions() {
  const [reactions, setReactions] = useState<ReactionMap>({});

  useEffect(() => {
    setReactions(readReactions());
  }, []);

  const setLocalReaction = useCallback(
    (textId: string, next: ReactionType | null) => {
      setReactions((prev) => {
        const updated = { ...prev };
        if (next === null) {
          delete updated[textId];
        } else {
          updated[textId] = next;
        }
        writeReactions(updated);
        return updated;
      });
    },
    []
  );

  return { reactions, setLocalReaction };
}
