"use client";

import { Bell, Settings, X } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);
  const openRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [panelSession, setPanelSession] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState({ top: 84, right: 16, maxHeight: 680 });
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [initialRowsHeight, setInitialRowsHeight] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setMounted(true), []);
  const closePopover = useCallback(() => { openRef.current = false; setOpen(false); }, []);
  const measure = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mobile = window.innerWidth < 640;
    const top = mobile ? 84 : Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - 260));
    const bottomReserve = mobile ? 80 + (Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-area-inset-bottom")) || 0) : 24;
    setPosition({ top, right: Math.max(8, window.innerWidth - rect.right), maxHeight: Math.max(180, Math.min(680, window.innerHeight - top - bottomReserve)) });
  }, []);

  const loadRecent = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");
    void refreshUnreadCount();
    try {
      const page = await fetchNotificationPage({ limit: 9 });
      if (requestRef.current === requestId) setNotifications(page.notifications);
    } catch (failure) {
      if (requestRef.current === requestId) setError(failure instanceof Error ? failure.message : "Notifications could not be loaded. Try again.");
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  }, [refreshUnreadCount]);

  useLayoutEffect(() => {
    const viewport = scrollRef.current;
    if (!open || loading || error || !viewport) {
      setInitialRowsHeight(null);
      return;
    }
    const rows = Array.from(viewport.querySelectorAll<HTMLElement>("[data-notification-dropdown-row]")).slice(0, 3);
    if (!rows.length) {
      setInitialRowsHeight(null);
      return;
    }
    const measureRows = () => {
      // offsetHeight includes divider borders and ignores Motion transforms.
      const naturalRowsHeight = rows.reduce((total, row) => total + row.offsetHeight, 0);
      const panel = panelRef.current;
      const header = panel?.querySelector("header");
      const footer = panel?.querySelector("footer");
      const availableHeight = Math.max(0, position.maxHeight - (panel?.clientTop ?? 0) * 2 - (header?.offsetHeight ?? 0) - (footer?.offsetHeight ?? 0));
      const height = Math.min(naturalRowsHeight, availableHeight);
      setInitialRowsHeight((current) => current === height ? current : height);
    };
    measureRows();
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measureRows);
    rows.forEach((row) => resizeObserver?.observe(row));
    return () => resizeObserver?.disconnect();
  }, [error, loading, notifications, open, position.maxHeight]);

  useEffect(() => {
    if (!open || loading || error) return;
    const viewport = scrollRef.current;
    const rows = viewport?.querySelectorAll<HTMLElement>("[data-notification-dropdown-row]");
    if (!viewport || !rows) return;
    const firstRows = new Set(Array.from(rows).slice(0, 3).map((row) => row.dataset.notificationId).filter((id): id is string => Boolean(id)));
    setRevealedIds((current) => {
      const idsToAdd = reducedMotion ? notifications.map((item) => item.id) : firstRows;
      const missing = Array.from(idsToAdd).filter((id) => !current.has(id));
      return missing.length ? new Set([...current, ...missing]) : current;
    });
    if (reducedMotion || rows.length <= 3) return;
    if (typeof IntersectionObserver === "undefined") {
      setRevealedIds(new Set(notifications.map((item) => item.id)));
      return;
    }
    let observer: IntersectionObserver;
    try {
      observer = new IntersectionObserver((entries) => {
        const ids = entries.filter((entry) => entry.isIntersecting).map((entry) => (entry.target as HTMLElement).dataset.notificationId).filter((id): id is string => Boolean(id));
        if (ids.length) setRevealedIds((current) => {
          const missing = ids.filter((id) => !current.has(id));
          return missing.length ? new Set([...current, ...missing]) : current;
        });
      }, { root: viewport, threshold: 0.12 });
      Array.from(rows).slice(3).forEach((row) => observer.observe(row));
    } catch {
      setRevealedIds(new Set(notifications.map((item) => item.id)));
      return;
    }
    return () => observer.disconnect();
  }, [error, loading, notifications, open, panelSession, reducedMotion]);

  useEffect(() => {
    if (!open) return;
    measure();
    const onResize = () => measure();
    const onScroll = () => measure();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node) || (triggerRef.current?.contains(target) ?? false) || (panelRef.current?.contains(target) ?? false)) return;
      closePopover();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePopover();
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
  }, [closePopover, open, measure]);

  useEffect(() => { closePopover(); }, [closePopover, pathname]);
  useEffect(() => {
    const close = () => closePopover();
    window.addEventListener("abii:close-notification-popover", close);
    return () => window.removeEventListener("abii:close-notification-popover", close);
  }, [closePopover]);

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
      closePopover();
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
  const panel = mounted ? createPortal(
    <AnimatePresence mode="wait">
      {open && <m.section key={panelSession} ref={panelRef} id="notification-popover" role="region" aria-label="Recent notifications" initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }} animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }} exit={reducedMotion ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, y: -4, transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] } }} transition={{ duration: reducedMotion ? 0.12 : 0.24, ease: [0.22, 1, 0.36, 1] }} className="fixed z-[100] flex w-[min(24rem,calc(100vw-1rem))] origin-top-right flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_16px_48px_rgba(47,41,48,0.16)] max-sm:!top-[84px] max-sm:!right-2 max-sm:!left-2 max-sm:!w-auto max-sm:origin-top" style={{ top: position.top, right: position.right, maxHeight: position.maxHeight }}>
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-2.5 sm:px-4">
        <h2 tabIndex={-1} className="min-w-0 text-[15px] font-semibold tracking-[-0.02em] text-foreground focus-visible:outline-none">Notifications</h2>
        <div className="flex shrink-0 items-center gap-1"><button type="button" aria-label="Mark all notifications in your inbox as read" title="Marks all notifications in your inbox as read" disabled={busyAll || unreadCountStatus !== "available" || unreadCount === 0} onClick={() => void markAll()} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-50">{busyAll ? "Updating…" : "Mark all as read"}</button><button type="button" aria-label="Close recent notifications" onClick={() => { closePopover(); triggerRef.current?.focus(); }} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><X aria-hidden="true" className="size-4"/></button></div>
      </header>
      <div ref={scrollRef} data-notification-dropdown-scroll="" className="min-h-0 max-h-[min(30rem,calc(100dvh-14rem))] flex-1 overflow-y-auto overscroll-contain" style={initialRowsHeight === null ? undefined : { height: initialRowsHeight, maxHeight: initialRowsHeight, flex: "none" }}>
        {error && <div className="m-3 rounded-xl bg-error-bg px-3 py-2.5 text-xs leading-5 text-error-text" role="alert"><p>{error}</p><button type="button" onClick={() => void loadRecent()} className="mt-1 font-semibold underline underline-offset-2">Try again</button></div>}
        {loading ? <div role="status" aria-label="Loading recent notifications" aria-busy="true" className="divide-y divide-border"><span className="sr-only">Loading notifications…</span>{Array.from({ length: 3 }, (_, index) => <NotificationItemSkeleton key={index} compact/>)}</div>
          : !error && notifications.length === 0 ? <div className="px-5 py-8 text-center"><p className="text-sm font-semibold text-foreground">All caught up!</p><p className="mx-auto mt-1 max-w-[28ch] text-xs leading-5 text-muted">Nothing new right now. Abii will keep your learning updates here.</p></div>
            : !error && <div className="divide-y divide-border">{notifications.map((notification, index) => {
              const delay = index < 3 ? [180, 300, 420][index] : 0;
              const revealed = reducedMotion || revealedIds.has(notification.id);
              return <m.div key={notification.id} data-notification-dropdown-row="" data-notification-id={notification.id} data-row-index={index} data-reveal-delay={delay} initial={reducedMotion ? false : { opacity: 0, y: 16 }} animate={revealed ? reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 } : { opacity: 0, y: 16 }} transition={{ duration: reducedMotion ? 0.12 : 0.38, delay: reducedMotion ? 0 : delay / 1000, ease: [0.22, 1, 0.36, 1] }}><NotificationItem notification={notification} compact busy={busyId === notification.id} onOpen={(item) => void markRead(item, Boolean(item.target))} onMarkRead={(item) => void markRead(item, false)} /></m.div>;
            })}</div>}
      </div>
      <footer className="flex shrink-0 items-center gap-2 border-t border-border p-2"><Link href="/notifications" onClick={closePopover} aria-label="View all notifications" className="flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2">View all notifications</Link><Link href="/settings#notification-preferences" onClick={closePopover} aria-label="Manage notification preferences" title="Manage notification preferences" className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border text-muted transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><Settings aria-hidden="true" className="size-4"/></Link></footer>
    </m.section>}
    </AnimatePresence>, document.body) : null;

  return <>
    <button ref={triggerRef} type="button" aria-label={accessibleLabel} aria-expanded={open} aria-controls="notification-popover" onClick={() => { window.dispatchEvent(new Event("abii:close-profile-menu")); const nextOpen = !openRef.current; openRef.current = nextOpen; if (nextOpen) { setPanelSession((session) => session + 1); setRevealedIds(new Set()); void loadRecent(); } setOpen(nextOpen); }} className="relative flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">
      <Bell aria-hidden="true" className="h-[19px] w-[19px]" />
      {countLabel && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex min-h-[17px] min-w-[17px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold leading-none text-primary-foreground ring-2 ring-white">{countLabel}</span>}
    </button>
    {panel ?? <span id="notification-popover" className="sr-only" />}
  </>;
}
