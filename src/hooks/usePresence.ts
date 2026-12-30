"use client";

import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import {
  getSupabaseBrowserClient,
  isSupabasePublicConfigured,
} from "@/lib/supabase/client";

export type PresenceStatus = "reading" | "writing";

export interface PresenceSnapshot {
  reading: number;
  writing: number;
  connection: "connected" | "connecting" | "offline" | "locked";
}

function getOrCreateTabId(): string {
  const fallback = `tab_${Math.random().toString(36).slice(2, 12)}`;
  if (typeof window === "undefined") return fallback;
  try {
    const key = "unsent_presence_tab_id_v1";
    const existing = window.sessionStorage.getItem(key);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : fallback;
    window.sessionStorage.setItem(key, generated);
    return generated;
  } catch {
    return fallback;
  }
}

export function usePresence(
  status: PresenceStatus,
  locked: boolean
): PresenceSnapshot {
  const [snapshot, setSnapshot] = useState<PresenceSnapshot>({
    reading: 0,
    writing: 0,
    connection: locked
      ? "locked"
      : isSupabasePublicConfigured()
        ? "connecting"
        : "offline",
  });

  const channelRef = useRef<RealtimeChannel | null>(null);
  const statusRef = useRef<PresenceStatus>(status);
  statusRef.current = status;

  useEffect(() => {
    if (locked) {
      setSnapshot({ reading: 0, writing: 0, connection: "locked" });
      return;
    }

    const client = getSupabaseBrowserClient();
    if (!client) {
      setSnapshot({ reading: 0, writing: 0, connection: "offline" });
      return;
    }

    const presenceKey = getOrCreateTabId();
    const channel = client.channel("unsent-2027-live", {
      config: { presence: { key: presenceKey } },
    });
    channelRef.current = channel;

    const computeCounts = () => {
      const state = channel.presenceState<{ status?: PresenceStatus }>();
      let reading = 0;
      let writing = 0;

      for (const entries of Object.values(state)) {
        const latest = entries[entries.length - 1];
        if (latest?.status === "writing") {
          writing += 1;
        } else {
          reading += 1;
        }
      }

      setSnapshot({ reading, writing, connection: "connected" });
    };

    channel
      .on("presence", { event: "sync" }, computeCounts)
      .on("presence", { event: "join" }, computeCounts)
      .on("presence", { event: "leave" }, computeCounts)
      .subscribe(async (subStatus) => {
        if (subStatus === "SUBSCRIBED") {
          await channel.track({ status: statusRef.current });
        } else if (subStatus === "CHANNEL_ERROR" || subStatus === "TIMED_OUT") {
          setSnapshot((prev) => ({ ...prev, connection: "offline" }));
        }
      });

    return () => {
      channelRef.current = null;
      void client.removeChannel(channel);
    };
  }, [locked]);

  useEffect(() => {
    const channel = channelRef.current;
    if (!channel || locked) return;
    void channel.track({ status }).catch(() => {
      // Ignore transient errors while reconnecting
    });
  }, [status, locked]);

  return snapshot;
}
