"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const IDLE_TIMEOUT_MS = 5 * 60 * 1000;
const CLIPBOARD_CLEAR_MS = 60 * 1000;

interface UseVaultAutoLockOptions {
  isUnlocked: boolean;
  onLock: (reason: string) => void;
}

export function useVaultAutoLock({
  isUnlocked,
  onLock,
}: UseVaultAutoLockOptions) {
  const [clipboardRemainingSec, setClipboardRemainingSec] = useState<number>(0);
  const idleTimerRef = useRef<number | null>(null);
  const clipboardTimerRef = useRef<number | null>(null);
  const clipboardIntervalRef = useRef<number | null>(null);
  const copiedSecretRef = useRef<string | null>(null);
  const lastActivityRef = useRef<number>(0);
  const onLockRef = useRef(onLock);
  onLockRef.current = onLock;

  const clearClipboardNow = useCallback(async () => {
    if (clipboardTimerRef.current !== null) {
      window.clearTimeout(clipboardTimerRef.current);
      clipboardTimerRef.current = null;
    }
    if (clipboardIntervalRef.current !== null) {
      window.clearInterval(clipboardIntervalRef.current);
      clipboardIntervalRef.current = null;
    }

    const previousSecret = copiedSecretRef.current;
    copiedSecretRef.current = null;
    setClipboardRemainingSec(0);

    if (!previousSecret || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    try {
      await navigator.clipboard.writeText("");
    } catch {
      // Clipboard write may be denied when tab loses focus; ignore silently.
    }
  }, []);

  const copyWithAutoClear = useCallback(
    async (value: string, isSecret: boolean) => {
      await navigator.clipboard.writeText(value);
      if (!isSecret) return;

      if (clipboardTimerRef.current !== null) {
        window.clearTimeout(clipboardTimerRef.current);
      }
      if (clipboardIntervalRef.current !== null) {
        window.clearInterval(clipboardIntervalRef.current);
      }

      copiedSecretRef.current = value;
      const expiresAt = Date.now() + CLIPBOARD_CLEAR_MS;
      setClipboardRemainingSec(Math.ceil(CLIPBOARD_CLEAR_MS / 1000));

      clipboardIntervalRef.current = window.setInterval(() => {
        const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
        setClipboardRemainingSec(remaining);
      }, 1000);

      clipboardTimerRef.current = window.setTimeout(() => {
        void clearClipboardNow();
      }, CLIPBOARD_CLEAR_MS);
    },
    [clearClipboardNow]
  );

  useEffect(() => {
    if (!isUnlocked) {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      void clearClipboardNow();
      return;
    }

    const resetIdleTimer = () => {
      const now = Date.now();
      if (now - lastActivityRef.current < 1000 && idleTimerRef.current !== null) {
        return;
      }
      lastActivityRef.current = now;
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        void clearClipboardNow();
        onLockRef.current("Vault locked automatically after 5 minutes of inactivity.");
      }, IDLE_TIMEOUT_MS);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        void clearClipboardNow();
        onLockRef.current("Vault locked automatically when switching tabs.");
      }
    };

    const handlePageHide = () => {
      void clearClipboardNow();
      onLockRef.current("Vault locked.");
    };

    resetIdleTimer();

    const activityEvents: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "mousemove",
      "scroll",
    ];
    for (const evt of activityEvents) {
      window.addEventListener(evt, resetIdleTimer, { passive: true });
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      for (const evt of activityEvents) {
        window.removeEventListener(evt, resetIdleTimer);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [isUnlocked, clearClipboardNow]);

  return {
    clipboardRemainingSec,
    copyWithAutoClear,
    clearClipboardNow,
  };
}
