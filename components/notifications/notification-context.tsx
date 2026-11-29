"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

type NotificationContextValue = {
  unreadCount: number | null;
  unreadCountStatus: "loading" | "available" | "unavailable";
  studyTimezone: string;
  refreshUnreadCount: () => Promise<void>;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children, userId, studyTimezone }: { children: ReactNode; userId: string; studyTimezone: string }) {
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [unreadCountStatus, setUnreadCountStatus] = useState<"loading" | "available" | "unavailable">("loading");
  const requestGeneration = useRef(0);
  const refreshUnreadCount = useCallback(async () => {
    const generation = ++requestGeneration.current;
    try {
      const response = await fetch("/api/notifications/unread-count", { cache: "no-store" });
      if (!response.ok) { if (generation === requestGeneration.current) setUnreadCountStatus("unavailable"); return; }
      const payload: unknown = await response.json();
      if (generation !== requestGeneration.current) return;
      if (typeof payload === "object" && payload !== null && "unreadCount" in payload && typeof payload.unreadCount === "number" && Number.isInteger(payload.unreadCount) && payload.unreadCount >= 0) { setUnreadCount(payload.unreadCount); setUnreadCountStatus("available"); }
      else setUnreadCountStatus("unavailable");
    } catch { if (generation === requestGeneration.current) setUnreadCountStatus("unavailable"); /* Notification sync must not hold up the authenticated shell. */ }
  }, []);

  useEffect(() => {
    setUnreadCount(null);
    setUnreadCountStatus("loading");
    void refreshUnreadCount();
    const onFocus = () => { if (document.visibilityState === "visible") void refreshUnreadCount(); };
    const onVisibility = () => { if (document.visibilityState === "visible") void refreshUnreadCount(); };
    const onChanged = () => { void refreshUnreadCount(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("abii:notifications-changed", onChanged);
    return () => {
      requestGeneration.current += 1;
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("abii:notifications-changed", onChanged);
    };
  }, [userId, refreshUnreadCount]);

  const value = useMemo(() => ({ unreadCount, unreadCountStatus, studyTimezone, refreshUnreadCount }), [unreadCount, unreadCountStatus, studyTimezone, refreshUnreadCount]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications(): NotificationContextValue {
  const value = useContext(NotificationContext);
  if (!value) throw new Error("useNotifications must be used inside NotificationProvider.");
  return value;
}

export function notifyStateChanged(): void {
  window.dispatchEvent(new Event("abii:notifications-changed"));
}
