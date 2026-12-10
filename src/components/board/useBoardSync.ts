"use client";

import { useCallback, useEffect, useRef } from "react";
import { SYNC_CONFIG } from "@/constants/config";
import { readSyncLocal, syncNow, type SyncBoardIO } from "@/lib/board/sync";
import { storedTeam } from "@/lib/board/sync-io";

/**
 * Keeps this board in step with the coach's other devices, when sync is on here. It looks for a newer
 * copy when the board opens, when the coach comes back to it, when the signal returns and every minute
 * while it is in view, and sends this device's board a moment after it saves. With sync off on this
 * device it does nothing at all: no requests are made.
 *
 * `take` replaces the board with one from another device, the way a change from another tab is taken.
 * It returns a function to call after every successful save. The function stays the same between renders.
 */
export function useBoardSync(off: boolean, take: (json: string) => void): () => void {
  const takeRef = useRef(take);
  useEffect(() => {
    takeRef.current = take;
  });

  const round = useCallback(() => {
    if (off || !readSyncLocal()) return;
    const io: SyncBoardIO = { read: storedTeam, take: (json) => takeRef.current(json) };
    void syncNow(io);
  }, [off]);

  useEffect(() => {
    if (off) return;
    round();
    const onVisible = () => {
      if (document.visibilityState === "visible") round();
    };
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") round();
    }, SYNC_CONFIG.pollMs);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", round);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", round);
    };
  }, [off, round]);

  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (pushTimer.current) clearTimeout(pushTimer.current);
    },
    [],
  );
  const saved = useCallback(() => {
    if (off || !readSyncLocal()) return;
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(round, SYNC_CONFIG.pushDebounceMs);
  }, [off, round]);

  return saved;
}
