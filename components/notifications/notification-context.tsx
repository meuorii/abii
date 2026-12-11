"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useToast } from "@/components/ui/toast-provider";
import type { NotificationDTO } from "@/lib/notifications/contracts";
import { markAllNotificationsRead, markNotificationRead } from "./notification-client";

type NotificationContextValue = {
  unreadCount: number | null;
  unreadCountStatus: "loading" | "available" | "unavailable";
  studyTimezone: string;
  refreshUnreadCount: () => Promise<void>;
  busyReadId: string | null;
  markingAll: boolean;
  markRead: (notification: NotificationDTO, explicit: boolean) => Promise<"accepted" | "failed" | "busy">;
  markAll: () => Promise<void>;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children, userId, studyTimezone }: { children: ReactNode; userId: string; studyTimezone: string }) {
  const { toast } = useToast();
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [unreadCountStatus, setUnreadCountStatus] = useState<"loading" | "available" | "unavailable">("loading");
  const requestGeneration = useRef(0);
  const mutationGeneration = useRef(0);
  const pendingMutation = useRef<string | null>(null);
  const acceptedReadIds = useRef(new Set<string>());
  const [busyReadId, setBusyReadId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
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
    pendingMutation.current = null;
    acceptedReadIds.current.clear();
    setBusyReadId(null);
    setMarkingAll(false);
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
      mutationGeneration.current += 1;
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("abii:notifications-changed", onChanged);
    };
  }, [userId, refreshUnreadCount]);

  const markRead = useCallback(async (notification: NotificationDTO, explicit: boolean) => {
    if (notification.readAt || acceptedReadIds.current.has(notification.id)) return "accepted";
    if (pendingMutation.current) return "busy";
    const generation = mutationGeneration.current;
    pendingMutation.current = notification.id;
    setBusyReadId(notification.id);
    try {
      await markNotificationRead(notification.id);
      if (generation !== mutationGeneration.current) return "busy";
      acceptedReadIds.current.add(notification.id);
      if (explicit) toast({ kind: "success", title: "Notification marked as read." });
      notifyStateChanged();
      return "accepted";
    } catch (failure) {
      if (generation !== mutationGeneration.current) return "busy";
      toast({ kind: "error", title: "Couldn’t update this notification", message: failure instanceof Error ? failure.message : "Please try again." });
      return "failed";
    } finally {
      if (generation === mutationGeneration.current) {
        pendingMutation.current = null;
        setBusyReadId(null);
      }
    }
  }, [toast]);

  const markAll = useCallback(async () => {
    if (pendingMutation.current || unreadCountStatus !== "available" || !unreadCount) return;
    const generation = mutationGeneration.current;
    pendingMutation.current = "all";
    setMarkingAll(true);
    try {
      const modifiedCount = await markAllNotificationsRead();
      if (generation !== mutationGeneration.current) return;
      if (modifiedCount > 0) toast({ kind: "success", title: "All notifications marked as read." });
      notifyStateChanged();
    } catch (failure) {
      if (generation !== mutationGeneration.current) return;
      toast({ kind: "error", title: "Couldn’t update your notifications", message: failure instanceof Error ? failure.message : "Please try again." });
    } finally {
      if (generation === mutationGeneration.current) {
        pendingMutation.current = null;
        setMarkingAll(false);
      }
    }
  }, [toast, unreadCount, unreadCountStatus]);

  const value = useMemo(() => ({
    unreadCount, unreadCountStatus, studyTimezone, refreshUnreadCount, busyReadId, markingAll, markRead, markAll,
  }), [unreadCount, unreadCountStatus, studyTimezone, refreshUnreadCount, busyReadId, markingAll, markRead, markAll]);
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
