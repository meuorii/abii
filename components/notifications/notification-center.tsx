"use client";

import { learnerUnderlineState } from "@/components/ui/learner-underline-state";
import { RefreshCw, Settings2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { LearnerPagination } from "@/components/ui/learner-pagination";
import { ScrollReveal, StaggerItem } from "@/components/motion/scroll-reveal";
import { Button } from "@/components/ui/button";
import type { NotificationDTO } from "@/lib/notifications/contracts";
import { fetchNotificationPage } from "./notification-client";
import { useNotifications } from "./notification-context";
import { NOTIFICATION_FILTERS, type NotificationFilter } from "./notification-display";
import { notificationPageOptions } from "./notification-inbox-state";
import { NotificationRowsSkeleton } from "./notification-inbox-skeleton";
import { NotificationItem } from "./notification-item";
import { notificationLayout as layout, notificationSettingsHref } from "./notification-layout";

type PageDirection = "previous" | "next";
type PageRequest = { filter: NotificationFilter; number: number; cursor: string | null; initial?: boolean; direction?: PageDirection };

function dateKey(date: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  return `${parts.find((part) => part.type === "year")?.value}-${parts.find((part) => part.type === "month")?.value}-${parts.find((part) => part.type === "day")?.value}`;
}
function getDateLabel(value: string, timezone: string, now: Date): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Earlier";
  const today = dateKey(now, timezone);
  const yesterday = new Date(`${today}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const key = dateKey(date, timezone);
  return key === today ? "Today" : key === yesterday.toISOString().slice(0, 10) ? "Yesterday" : "Earlier";
}


const emptyCopy = {
  all: ["No notifications yet", "Your learning updates will appear here."],
  unread: ["You're all caught up!", "You've read all your updates."],
  reminders: ["No reminders yet", "Study and review reminders will appear here."],
  achievements: ["No achievement updates yet", "Badge and quiz milestones will appear here."],
  progress: ["No progress updates yet", "Your weekly study summaries will appear here."],
  system: ["No system notifications yet", "Account and Abii updates will appear here."],
} as const;

function EmptyState({ filter, onViewAll }: { filter: NotificationFilter; onViewAll: () => void }) {
  const [title, message] = emptyCopy[filter];
  return <div className={layout.empty}>
    <h3 className="text-base font-semibold text-foreground">{title}</h3>
    <p className="mt-2 text-sm leading-snug text-muted">{message}</p>
    {filter !== "all" && <button type="button" onClick={onViewAll} className={"mt-2 " + layout.ghost}>View all notifications</button>}
  </div>;
}

export function NotificationCenter() {
  const router = useRouter();
  const [navigating, startNavigation] = useTransition();
  const openingDestination = useRef(false);
  const { unreadCount, unreadCountStatus, studyTimezone, busyReadId, markingAll, markRead, markAll } = useNotifications();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<PageRequest | null>(null);
  const [failure, setFailure] = useState<{ request: PageRequest; message: string } | null>(null);
  const requestGeneration = useRef(0);
  const activeRequest = useRef<PageRequest | null>(null);
  const displayedRequest = useRef<PageRequest | null>(null);
  const selectedFilter = useRef<NotificationFilter>("all");
  const pageCursors = useRef<(string | null)[]>([null]);
  const allFilter = useRef<HTMLButtonElement>(null);

  const loadPage = useCallback(async (request: PageRequest) => {
    const generation = ++requestGeneration.current;
    activeRequest.current = request;
    setFailure(null);
    setLoading(Boolean(request.initial));
    setPending(request.initial ? null : request);
    try {
      let number = request.number;
      let cursor = request.cursor;
      let page = await fetchNotificationPage(notificationPageOptions(request.filter, cursor ?? undefined));
      while (generation === requestGeneration.current && page.notifications.length === 0 && !page.hasMore && number > 1) {
        const previousCursor = pageCursors.current[number - 2];
        if (previousCursor === undefined) break;
        number -= 1;
        cursor = previousCursor;
        page = await fetchNotificationPage(notificationPageOptions(request.filter, cursor ?? undefined));
      }
      if (generation !== requestGeneration.current) return;
      displayedRequest.current = { filter: request.filter, number, cursor };
      setItems(page.notifications);
      setCurrentPage(number);
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
      pageCursors.current[number - 1] = cursor;
      pageCursors.current[number] = page.nextCursor;
      pageCursors.current.length = number + 1;
    } catch (error) {
      if (generation === requestGeneration.current) {
        setFailure({ request, message: error instanceof Error ? error.message : "Notifications could not be loaded. Try again." });
      }
    } finally {
      if (generation === requestGeneration.current) {
        activeRequest.current = null;
        setLoading(false);
        setPending(null);
      }
    }
  }, []);

  useEffect(() => {
    pageCursors.current = [null];
    displayedRequest.current = null;
    void loadPage({ filter, number: 1, cursor: null, initial: true });
    return () => { requestGeneration.current += 1; activeRequest.current = null; };
  }, [filter, loadPage]);

  useEffect(() => {
    const onChanged = () => {
      if (selectedFilter.current !== filter) return;
      void loadPage(activeRequest.current ?? displayedRequest.current ?? { filter, number: 1, cursor: null, initial: true });
    };
    window.addEventListener("abii:notifications-changed", onChanged);
    return () => window.removeEventListener("abii:notifications-changed", onChanged);
  }, [filter, loadPage]);

  function changeFilter(next: NotificationFilter) {
    if (next === selectedFilter.current) return;
    selectedFilter.current = next;
    requestGeneration.current += 1;
    activeRequest.current = null;
    setLoading(true);
    setItems([]);
    setFailure(null);
    setCurrentPage(1);
    setHasMore(false);
    setNextCursor(null);
    setFilter(next);
  }

  function navigatePage(direction: PageDirection) {
    if (activeRequest.current || loading || failure?.request.initial) return;
    const number = currentPage + (direction === "next" ? 1 : -1);
    const cursor = direction === "next" ? nextCursor : pageCursors.current[number - 1];
    if (number < 1 || (direction === "next" && (!hasMore || !cursor)) || (number > 1 && !cursor)) return;
    void loadPage({ filter, number, cursor: cursor ?? null, direction });
  }

  useEffect(() => {
    if (!navigating) openingDestination.current = false;
  }, [navigating]);

  async function openNotification(notification: NotificationDTO) {
    const destination = notification.target;
    if (destination && openingDestination.current) return;
    if (destination) openingDestination.current = true;
    const result = await markRead(notification, !notification.target);
    if (destination && result === "accepted") startNavigation(() => router.push(destination));
    else if (destination) openingDestination.current = false;
  }

  const groupedItems = useMemo(() => {
    const now = new Date();
    const groups = new Map<string, NotificationDTO[]>();
    for (const item of items) {
      const label = getDateLabel(item.createdAt, studyTimezone, now);
      const rows = groups.get(label);
      if (rows) rows.push(item);
      else groups.set(label, [item]);
    }
    return ["Today", "Yesterday", "Earlier"].flatMap((label) => {
      const rows = groups.get(label);
      return rows ? [[label, rows] as const] : [];
    });
  }, [items, studyTimezone]);
  const unreadLabel = unreadCountStatus === "loading" ? "Loading unread count…" :
    unreadCountStatus === "unavailable" || unreadCount === null ? "Unread count unavailable" :
    new Intl.NumberFormat().format(unreadCount) + " unread";
  const readLocked = markingAll || busyReadId !== null;

  return <div className={layout.workspace}>
    <AbiiPageHero variant="notifications" headingId="notifications-hero-title" eyebrow={<p>Your learning updates</p>}
      title={<h1 className="abii-hero-heading">A little update, <span className="abii-hero-emphasis">just for you!</span></h1>}
      description={<p>Stay up to date with reminders and achievements.</p>} mascotSrc="/dashboard-hero/notifications.png"
      mascotAlt="Abii sharing learning updates" priority />
    <ScrollReveal ownership="layout" className="min-w-0" revealOnFocus>
      <section aria-labelledby="notification-inbox-title" className={layout.inbox}>
        <header className={layout.header}>
          <div className="min-w-0">
            <h2 id="notification-inbox-title" className={layout.heading}>Your Notifications</h2>
            <p aria-live="polite" className={layout.unreadCount}>{unreadLabel}</p>
          </div>
          <div className={layout.headerActions}>
            <button type="button" aria-label="Mark all notifications in your inbox as read"
              disabled={unreadCountStatus !== "available" || !unreadCount || readLocked} onClick={() => void markAll()} className={layout.markAll}>
              {markingAll ? "Updating…" : "Mark all as read"}
            </button>
            <Link href={notificationSettingsHref} aria-label="Notification settings" className={layout.iconButton}><Settings2 aria-hidden="true" className="size-5" /></Link>
          </div>
        </header>
        <div role="group" aria-label="Notification filters" className={layout.filters}>
          {NOTIFICATION_FILTERS.map((option) => <button key={option.id} ref={option.id === "all" ? allFilter : undefined}
            type="button" aria-pressed={filter === option.id} onClick={() => changeFilter(option.id)}
            className={`${layout.filter} ${filter === option.id ? learnerUnderlineState.selected + " font-semibold" : learnerUnderlineState.idle}`}>{option.label}</button>)}
        </div>
        {loading ? <NotificationRowsSkeleton /> : failure?.request.initial ?
          <div className={layout.empty}>
            <p role="alert" className="text-sm text-error-text">{failure.message}</p>
            <Button variant="outline" className="mt-3" onClick={() => void loadPage(failure.request)}><RefreshCw aria-hidden="true" className="size-4" />Try again</Button>
          </div> : items.length === 0 ? <EmptyState filter={filter} onViewAll={() => { changeFilter("all"); allFilter.current?.focus(); }} /> :
          <div aria-busy={Boolean(pending)} className={layout.groups}>
            {groupedItems.map(([label, rows]) => <section key={label} aria-label={label}>
              <h3 className={layout.dateHeading}>{label}</h3>
              <div className="divide-y divide-border">{rows.map((notification, index) =>
                <StaggerItem key={notification.id} index={index} revealOnFocus preserveShownOnReconfigure
                  className="relative focus-within:z-10 [@media(hover:hover)_and_(pointer:fine)]:hover:z-10">
                  <NotificationItem notification={notification} busy={busyReadId === notification.id} readLocked={readLocked}
                    onOpen={(item) => void openNotification(item)} />
                </StaggerItem>)}</div>
            </section>)}
          </div>}
        {pending?.direction && <p role="status" className="mt-3 text-center text-xs text-muted">Loading {pending.direction} page…</p>}
        {failure && !failure.request.initial && <div className="mt-4 rounded-xl bg-error-bg p-3 text-sm text-error-text" role="alert">
          <p>{failure.message}</p>
          <button type="button" onClick={() => void loadPage(failure.request)} className="mt-1 min-h-11 rounded font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-primary-hover">Try again</button>
        </div>}
        <LearnerPagination currentPage={currentPage} itemCount={loading || failure?.request.initial ? undefined : items.length}
          itemLabel="notifications" hasPrevious={currentPage > 1} hasNext={hasMore && Boolean(nextCursor)}
          pending={loading || Boolean(pending)} onPrevious={() => navigatePage("previous")} onNext={() => navigatePage("next")} className={layout.pagination} />
      </section>
    </ScrollReveal>
  </div>;
}
