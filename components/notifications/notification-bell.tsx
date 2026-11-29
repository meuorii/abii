"use client";

import { Bell, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast-provider";
import type { NotificationDTO } from "@/lib/notifications/contracts";
import { fetchNotificationPage, markAllNotificationsRead, markNotificationRead } from "./notification-client";
import { NotificationItem, NotificationItemSkeleton } from "./notification-item";
import { formatUnreadCount } from "./notification-display";
import { notifyStateChanged, useNotifications } from "./notification-context";
import Link from "next/link";

export function NotificationBell() {
  const pathname = usePathname();
  const router = useRouter();
  const { unreadCount, unreadCountStatus, refreshUnreadCount } = useNotifications();
  const { toast } = useToast();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const requestRef = useRef(0);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState({ top: 84, right: 16, maxHeight: 680 });
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setMounted(true), []);
  const measure = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({ top: Math.min(rect.bottom + 8, window.innerHeight - 260), right: Math.max(8, window.innerWidth - rect.right), maxHeight: Math.max(280, window.innerHeight - rect.bottom - 24) });
  }, []);

  const loadRecent = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");
    void refreshUnreadCount();
    try {
      const page = await fetchNotificationPage({ limit: 5 });
      if (requestRef.current === requestId) setNotifications(page.notifications);
    } catch (failure) {
      if (requestRef.current === requestId) setError(failure instanceof Error ? failure.message : "Notifications could not be loaded. Try again.");
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    if (!open) return;
    measure();
    void loadRecent();
    const onResize = () => measure();
    const onScroll = () => measure();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node) || (triggerRef.current?.contains(target) ?? false) || (panelRef.current?.contains(target) ?? false)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    const focusFrame = requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>("h2")?.focus());
    return () => {
      requestRef.current += 1;
      cancelAnimationFrame(focusFrame);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, loadRecent, measure]);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener("abii:close-notification-popover", close);
    return () => window.removeEventListener("abii:close-notification-popover", close);
  }, []);

  async function markRead(notification: NotificationDTO, navigate: boolean) {
    if (busyId === notification.id) return;
    setBusyId(notification.id);
    if (!notification.readAt) {
      try {
        await markNotificationRead(notification.id);
        setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item));
        notifyStateChanged();
      } catch (failure) {
        toast({ kind: "error", title: "Couldn’t update this notification", message: failure instanceof Error ? failure.message : "Try again from the Notification Center." });
      }
    }
    setBusyId(null);
    if (navigate && notification.target) {
      setOpen(false);
      router.push(notification.target);
    }
  }

  async function markAll() {
    if (busyAll || unreadCount === 0) return;
    setBusyAll(true);
    setError("");
    try {
      await markAllNotificationsRead();
      const readAt = new Date().toISOString();
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? readAt })));
      await refreshUnreadCount();
      notifyStateChanged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Notifications could not be marked as read.");
    } finally { setBusyAll(false); }
  }

  const countLabel = unreadCountStatus === "available" ? formatUnreadCount(unreadCount) : "";
  const accessibleLabel = unreadCountStatus === "available" && unreadCount && unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications";
  const panel = open && mounted ? createPortal(
    <section ref={panelRef} id="notification-popover" role="region" aria-label="Recent notifications" className="fixed z-[100] w-[min(24rem,calc(100vw-1rem))] origin-top-right animate-[notification-panel-in_150ms_cubic-bezier(.23,1,.32,1)_both] max-sm:!top-[84px] max-sm:!right-2 max-sm:bottom-[calc(64px+env(safe-area-inset-bottom)+8px)] max-sm:left-2 max-sm:!w-auto max-sm:!max-h-none max-sm:origin-top motion-reduce:animate-[notification-panel-fade_120ms_ease-out_both] flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_16px_48px_rgba(47,41,48,0.16)]" style={{ top: position.top, right: position.right, maxHeight: position.maxHeight }}>
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-3.5">
        <div className="min-w-0"><h2 tabIndex={-1} className="text-[15px] font-semibold tracking-[-0.02em] text-foreground focus-visible:outline-none">Notifications</h2><p className="mt-0.5 text-[11px] text-muted" aria-live="polite">{unreadCountStatus === "loading" ? "Unread count loading" : unreadCountStatus === "unavailable" ? "Unread count unavailable" : unreadCount === 0 ? "You're all caught up" : `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}`}</p></div>
        <div className="flex shrink-0 items-center gap-1"><button type="button" aria-label="Mark all notifications in your inbox as read" title="Marks all notifications in your inbox as read" disabled={busyAll || unreadCountStatus !== "available" || unreadCount === 0} onClick={() => void markAll()} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-50">{busyAll ? "Updating…" : "Mark all as read"}</button><button type="button" aria-label="Close recent notifications" onClick={() => { setOpen(false); triggerRef.current?.focus(); }} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><X aria-hidden="true" className="size-4"/></button></div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {error && <div className="m-3 rounded-xl bg-error-bg px-3 py-2.5 text-xs leading-5 text-error-text" role="alert"><p>{error}</p><button type="button" onClick={() => void loadRecent()} className="mt-1 font-semibold underline underline-offset-2">Try again</button></div>}
        {loading ? <div role="status" aria-label="Loading recent notifications" aria-busy="true" className="divide-y divide-border"><span className="sr-only">Loading notifications…</span>{Array.from({ length: 5 }, (_, index) => <NotificationItemSkeleton key={index} compact/>)}</div>
          : !error && notifications.length === 0 ? <div className="px-5 py-8 text-center"><p className="text-sm font-semibold text-foreground">All caught up!</p><p className="mx-auto mt-1 max-w-[28ch] text-xs leading-5 text-muted">Nothing new right now. Abii will keep your learning updates here.</p></div>
            : !error && <div className="divide-y divide-border">{notifications.map((notification) => <NotificationItem key={notification.id} notification={notification} compact busy={busyId === notification.id} onOpen={(item) => void markRead(item, Boolean(item.target))} onMarkRead={(item) => void markRead(item, false)} />)}</div>}
      </div>
      <footer className="shrink-0 space-y-1 border-t border-border p-2"><Link href="/notifications" onClick={() => setOpen(false)} aria-label="View all notifications" className="flex min-h-10 items-center justify-center rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2">View all notifications</Link><Link href="/settings#notification-preferences" onClick={() => setOpen(false)} className="flex min-h-9 items-center justify-center rounded-xl px-3 text-xs font-semibold text-muted transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Manage notification preferences</Link></footer>
    </section>, document.body) : null;

  return <>
    <button ref={triggerRef} type="button" aria-label={accessibleLabel} aria-expanded={open} aria-controls="notification-popover" onClick={() => { window.dispatchEvent(new Event("abii:close-profile-menu")); setOpen((current) => !current); }} className="relative flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">
      <Bell aria-hidden="true" className="h-[19px] w-[19px]" />
      {countLabel && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex min-h-[17px] min-w-[17px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold leading-none text-primary-foreground ring-2 ring-white">{countLabel}</span>}
    </button>
    {panel ?? <span id="notification-popover" className="sr-only" />}
  </>;
}
