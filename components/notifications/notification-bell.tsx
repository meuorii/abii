"use client";

import { Bell, Settings, X } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { buttonClassNames } from "@/components/ui/button";
import type { NotificationDTO } from "@/lib/notifications/contracts";
import { fetchNotificationPage } from "./notification-client";
import { NotificationItem } from "./notification-item";
import { NotificationItemSkeleton } from "./notification-inbox-skeleton";
import { notificationPanelPosition, recentRowsHeight } from "./notification-inbox-state";
import { notificationCenterHref, notificationLayout as layout, notificationSettingsHref, RECENT_NOTIFICATION_LIMIT, RECENT_VISIBLE_ROWS } from "./notification-layout";
import { formatUnreadCount } from "./notification-display";
import { useNotifications } from "./notification-context";
import Link from "next/link";

export function NotificationBell() {
  const pathname = usePathname();
  const router = useRouter();
  const { unreadCount, unreadCountStatus, refreshUnreadCount, busyReadId, markingAll, markRead, markAll } = useNotifications();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [panelNode, setPanelNode] = useState<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);
  const openRef = useRef(false);
  const hasLoadedRecent = useRef(false);
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [panelSession, setPanelSession] = useState(0);
  const openCycle = useRef(0);
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState({ top: 84, right: 16, maxHeight: 680 });
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [initialRowsHeight, setInitialRowsHeight] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMounted(true);
    return () => { requestRef.current += 1; };
  }, []);
  const closePopover = useCallback(() => {
    openRef.current = false;
    requestRef.current += 1;
    setOpen(false);
  }, []);
  const measure = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const safeBottom = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-area-inset-bottom")) || 0;
    const next = notificationPanelPosition(window.innerWidth, window.visualViewport?.height ?? window.innerHeight, rect, safeBottom);
    setPosition((current) => current.top === next.top && current.right === next.right && current.maxHeight === next.maxHeight ? current : next);
  }, []);

  const loadRecent = useCallback(async (background = false) => {
    const requestId = ++requestRef.current;
    if (!background || !hasLoadedRecent.current) setLoading(true);
    setError("");
    try {
      const page = await fetchNotificationPage({ limit: RECENT_NOTIFICATION_LIMIT });
      if (requestRef.current === requestId) {
        hasLoadedRecent.current = true;
        setNotifications(page.notifications);
      }
    } catch (failure) {
      if (requestRef.current === requestId) setError(failure instanceof Error ? failure.message : "Notifications could not be loaded. Try again.");
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  }, []);

  useLayoutEffect(() => {
    const viewport = scrollRef.current;
    if (!open || loading || !viewport || !panelNode || panelNode.dataset.panelSession !== String(panelSession)) {
      setInitialRowsHeight(null);
      return;
    }
    const rows = Array.from(viewport.querySelectorAll<HTMLElement>("[data-notification-dropdown-row]")).slice(0, RECENT_VISIBLE_ROWS);
    if (!rows.length) {
      setInitialRowsHeight(null);
      return;
    }
    const header = panelNode.querySelector("header");
    const footer = panelNode.querySelector("footer");
    const measureRows = () => {
      // Height includes each row’s divider and excludes Motion’s translation.
      const availableHeight = position.maxHeight - panelNode.clientTop * 2 -
        (header?.getBoundingClientRect().height ?? 0) - (footer?.getBoundingClientRect().height ?? 0);
      const height = recentRowsHeight(rows.map((row) => row.getBoundingClientRect().height), availableHeight);
      setInitialRowsHeight((current) => current === height ? current : height);
    };
    measureRows();
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measureRows);
    rows.forEach((row) => resizeObserver?.observe(row));
    if (header) resizeObserver?.observe(header);
    if (footer) resizeObserver?.observe(footer);
    if (!resizeObserver) window.addEventListener("resize", measureRows);
    let watching = true;
    void document.fonts?.ready.then(() => { if (watching) measureRows(); });
    return () => {
      watching = false;
      resizeObserver?.disconnect();
      window.removeEventListener("resize", measureRows);
    };
  }, [loading, notifications, open, panelNode, panelSession, position.maxHeight]);

  useEffect(() => {
    if (!open || loading || !panelNode || panelNode.dataset.panelSession !== String(panelSession)) return;
    const viewport = scrollRef.current;
    const rows = viewport?.querySelectorAll<HTMLElement>("[data-notification-dropdown-row]");
    if (!viewport || !rows) return;
    const firstRows = new Set(Array.from(rows).slice(0, RECENT_VISIBLE_ROWS).map((row) => row.dataset.notificationId).filter((id): id is string => Boolean(id)));
    setRevealedIds((current) => {
      const idsToAdd = reducedMotion ? notifications.map((item) => item.id) : firstRows;
      const missing = Array.from(idsToAdd).filter((id) => !current.has(id));
      return missing.length ? new Set([...current, ...missing]) : current;
    });
    if (reducedMotion || rows.length <= RECENT_VISIBLE_ROWS) return;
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
      Array.from(rows).slice(RECENT_VISIBLE_ROWS).forEach((row) => observer.observe(row));
    } catch {
      setRevealedIds(new Set(notifications.map((item) => item.id)));
      return;
    }
    return () => observer.disconnect();
  }, [loading, notifications, open, panelNode, panelSession, reducedMotion]);

  useEffect(() => {
    if (!open) return;
    measure();
    const onResize = () => measure();
    const onScroll = () => measure();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node) || triggerRef.current?.contains(target) || panelNode?.contains(target)) return;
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
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", onResize);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
      viewport?.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [closePopover, open, measure, panelNode]);

  useEffect(() => {
    if (!open || panelNode?.dataset.panelSession !== String(panelSession)) return;
    panelNode.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, [open, panelNode, panelSession]);

  useEffect(() => { closePopover(); }, [closePopover, pathname]);
  useEffect(() => {
    const close = () => closePopover();
    window.addEventListener("abii:close-notification-popover", close);
    return () => window.removeEventListener("abii:close-notification-popover", close);
  }, [closePopover]);

  useEffect(() => {
    const onChanged = () => { if (openRef.current) void loadRecent(true); };
    window.addEventListener("abii:notifications-changed", onChanged);
    return () => window.removeEventListener("abii:notifications-changed", onChanged);
  }, [loadRecent]);

  async function openNotification(notification: NotificationDTO) {
    if (!openRef.current) return;
    const cycle = openCycle.current;
    const result = await markRead(notification, !notification.target);
    if (result === "busy" || !notification.target || !openRef.current || cycle !== openCycle.current) return;
    closePopover();
    router.push(notification.target);
  }

  const countLabel = unreadCountStatus === "available" ? formatUnreadCount(unreadCount) : "";
  const accessibleLabel = unreadCountStatus === "available" && unreadCount && unreadCount > 0 ? "Notifications, " + unreadCount + " unread" : "Notifications";
  const readLocked = markingAll || busyReadId !== null;
  const panel = mounted ? createPortal(
    <AnimatePresence mode="wait">
      {open && <m.section key={panelSession} ref={setPanelNode} data-panel-session={panelSession} id="notification-popover" role="region" aria-label="Recent notifications"
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        exit={reducedMotion ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, y: -4, transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] } }}
        transition={{ duration: reducedMotion ? 0.12 : 0.24, ease: [0.22, 1, 0.36, 1] }}
        className={layout.panel} style={{ top: position.top, right: position.right, maxHeight: position.maxHeight }}>
        <header className={layout.panelHeader}>
          <h2 tabIndex={-1} className="min-w-0 text-sm font-semibold text-foreground focus-visible:outline-none sm:text-base">Notifications</h2>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" aria-label="Mark all notifications in your inbox as read"
              disabled={readLocked || unreadCountStatus !== "available" || !unreadCount} onClick={() => void markAll()} className={layout.markAll + " text-xs!"}>
              {markingAll ? "Updating…" : "Mark all as read"}
            </button>
            <button type="button" aria-label="Close recent notifications" onClick={() => { closePopover(); triggerRef.current?.focus(); }} className={layout.iconButton}>
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        </header>
        <div ref={scrollRef} data-notification-dropdown-scroll="" role="region" aria-label="Notification list" tabIndex={0} className={layout.panelScroll}
          style={initialRowsHeight === null ? undefined : { height: initialRowsHeight, maxHeight: initialRowsHeight }}>
          {error && <div className="px-4 py-5 text-center text-xs leading-5 text-error-text" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => void loadRecent(notifications.length > 0)} className={layout.ghost + " mt-1"}>Try again</button>
          </div>}
          {loading ? <div role="status" aria-label="Loading recent notifications" aria-busy="true" className="divide-y divide-border">
            <span className="sr-only">Loading notifications…</span>
            {Array.from({ length: RECENT_VISIBLE_ROWS }, (_, index) => <NotificationItemSkeleton key={index} compact />)}
          </div> : !error && notifications.length === 0 ? <div className="px-4 py-7 text-center">
            <p className="text-sm font-semibold text-foreground">No notifications yet</p>
            <p className="mt-1 text-xs leading-snug text-muted">Your learning updates will appear here.</p>
          </div> : <div className="divide-y divide-border">{notifications.map((notification, index) => {
            const delay = index < RECENT_VISIBLE_ROWS ? [180, 300, 420][index] : 0;
            const revealed = reducedMotion || revealedIds.has(notification.id);
            return <m.div key={notification.id} data-notification-dropdown-row="" data-notification-id={notification.id} data-row-index={index} data-reveal-delay={delay}
              initial={reducedMotion ? false : { opacity: 0, y: 16 }} animate={revealed ? reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{ duration: reducedMotion ? 0.12 : 0.38, delay: reducedMotion ? 0 : delay / 1000, ease: [0.22, 1, 0.36, 1] }}>
              <NotificationItem notification={notification} compact busy={busyReadId === notification.id} readLocked={readLocked}
                onOpen={(item) => void openNotification(item)} />
            </m.div>;
          })}</div>}
        </div>
        <footer className={layout.panelFooter}>
          <Link href={notificationCenterHref} onClick={closePopover} className={buttonClassNames({ className: "min-h-12! min-w-0 flex-1 wrap-anywhere text-center" })}>View all notifications</Link>
          <Link href={notificationSettingsHref} onClick={closePopover} aria-label="Manage notification preferences" className={layout.iconButton + " size-12! border border-border"}>
            <Settings aria-hidden="true" className="size-4" />
          </Link>
        </footer>
      </m.section>}
    </AnimatePresence>, document.body) : null;

  function togglePopover() {
    window.dispatchEvent(new Event("abii:close-profile-menu"));
    if (openRef.current) { closePopover(); return; }
    openRef.current = true;
    openCycle.current += 1;
    setPanelSession(openCycle.current);
    setRevealedIds(new Set());
    setInitialRowsHeight(null);
    measure();
    setOpen(true);
    void loadRecent();
    void refreshUnreadCount();
  }

  return <>
    <button ref={triggerRef} type="button" aria-label={accessibleLabel} aria-expanded={open} aria-controls={open ? "notification-popover" : undefined}
      onClick={togglePopover} className="relative flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover aria-expanded:bg-secondary-surface aria-expanded:hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">
      <Bell aria-hidden="true" className="size-[19px]" />
      {countLabel && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex min-h-[17px] min-w-[17px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold leading-none text-primary-foreground ring-2 ring-white">{countLabel}</span>}
    </button>
    {panel}
  </>;
}
