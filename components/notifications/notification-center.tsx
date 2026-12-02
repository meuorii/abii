"use client";

import { Award, Bell, ChartNoAxesCombined, CheckCheck, RefreshCw, Settings2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { LearnerPagination } from "@/components/ui/learner-pagination";
import { SkeletonRegion } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast-provider";
import type { NotificationDTO, NotificationGroup } from "@/lib/notifications/contracts";
import { fetchNotificationPage, markAllNotificationsRead, markNotificationRead } from "./notification-client";
import { NOTIFICATION_FILTERS, type NotificationFilter } from "./notification-display";
import { NotificationItem, NotificationItemSkeleton } from "./notification-item";
import { notifyStateChanged, useNotifications } from "./notification-context";
import { ScrollReveal, StaggerItem } from "@/components/motion/scroll-reveal";
import { Button, buttonClassNames } from "@/components/ui/button";

const PAGE_SIZE = 6;
const groupByFilter: Partial<Record<NotificationFilter, NotificationGroup>> = { reminders: "reminders", achievements: "achievements", system: "system" };
const progressType = { progress: "weekly_progress" } as const;
const categoryGuide = [
  { title: "Reminders", text: "Study and review reminders.", Icon: Bell },
  { title: "Achievements", text: "Badges and quiz milestones.", Icon: Award },
  { title: "Progress", text: "Weekly learning summaries.", Icon: ChartNoAxesCombined },
  { title: "System", text: "Security and Abii updates.", Icon: ShieldCheck },
];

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

function EmptyState({ filter, onViewAll }: { filter: NotificationFilter; onViewAll: () => void }) {
  const unread = filter === "unread";
  const title = unread ? "You're all caught up!" : "All caught up!";
  const categoryMessages: Partial<Record<NotificationFilter, string>> = { reminders: "No reminder updates yet.", achievements: "No achievement updates yet.", progress: "No progress updates yet.", system: "No system notifications yet." };
  const message = unread ? "You've read all your updates." : filter === "all" ? "Nothing new right now. Abii will keep your learning updates here." : categoryMessages[filter] ?? "Nothing new right now.";
  return <div className="flex min-h-[250px] flex-1 flex-col items-center justify-center px-5 py-10 text-center"><span aria-hidden="true" className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-secondary-surface text-primary"><Bell className="size-6" strokeWidth={1.8}/></span><h2 className="text-base font-semibold text-foreground">{title}</h2><p className="mt-1 max-w-[34ch] text-sm leading-6 text-muted">{message}</p>{filter !== "all" && filter !== "unread" && <button type="button" onClick={onViewAll} className="mt-4 min-h-10 rounded-xl px-3 text-sm font-semibold text-primary hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">View all notifications</button>}</div>;
}

function ListSkeleton() {
  return <SkeletonRegion label="Loading notifications" className="flex-1 divide-y divide-border">{Array.from({ length: PAGE_SIZE }, (_, index) => <NotificationItemSkeleton key={index}/>)}</SkeletonRegion>;
}

export function NotificationCenter() {
  const router = useRouter();
  const { toast } = useToast();
  const { unreadCount, unreadCountStatus, studyTimezone, refreshUnreadCount } = useNotifications();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [pagePending, setPagePending] = useState(false);
  const [pendingDirection, setPendingDirection] = useState<"previous" | "next" | null>(null);
  const [failedDirection, setFailedDirection] = useState<"previous" | "next" | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pageError, setPageError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const requestGeneration = useRef(0);
  const loadingPage = useRef(false);
  const pageCursors = useRef<(string | null)[]>([null]);
  const ignoreOwnChangeEvent = useRef(false);
  const inboxRef = useRef<HTMLElement>(null);

  const requestOptions = useCallback((currentFilter: NotificationFilter, cursor?: string) => ({
    limit: PAGE_SIZE,
    ...(currentFilter === "unread" ? { unreadOnly: true } : {}),
    ...(groupByFilter[currentFilter] ? { group: groupByFilter[currentFilter] } : {}),
    ...(currentFilter === "progress" ? { type: progressType.progress } : {}),
    ...(cursor ? { cursor } : {}),
  }), []);

  const loadFirstPage = useCallback(async (currentFilter: NotificationFilter = filter) => {
    const generation = ++requestGeneration.current;
    loadingPage.current = true;
    pageCursors.current = [null];
    setCurrentPage(1); setItems([]); setNextCursor(null); setHasMore(false); setPageError(""); setError(""); setPagePending(false); setPendingDirection(null); setLoading(true);
    try {
      const page = await fetchNotificationPage(requestOptions(currentFilter));
      if (generation !== requestGeneration.current) return;
      setItems(page.notifications); setNextCursor(page.nextCursor); setHasMore(page.hasMore); pageCursors.current[1] = page.nextCursor;
    } catch (failure) {
      if (generation === requestGeneration.current) setError(failure instanceof Error ? failure.message : "Notifications could not be loaded. Try again.");
    } finally {
      if (generation === requestGeneration.current) { loadingPage.current = false; setLoading(false); }
    }
  }, [filter, requestOptions]);

  useEffect(() => {
    loadingPage.current = false;
    void loadFirstPage(filter);
    return () => { requestGeneration.current += 1; loadingPage.current = false; };
  }, [filter, reloadToken, loadFirstPage]);

  useEffect(() => {
    const onChanged = () => {
      if (ignoreOwnChangeEvent.current) { ignoreOwnChangeEvent.current = false; return; }
      setReloadToken((token) => token + 1);
    };
    window.addEventListener("abii:notifications-changed", onChanged);
    return () => window.removeEventListener("abii:notifications-changed", onChanged);
  }, []);

  const navigatePage = useCallback(async (direction: "previous" | "next") => {
    if (loadingPage.current || loading || error) return;
    const targetPage = currentPage + (direction === "next" ? 1 : -1);
    if (targetPage < 1 || (direction === "next" && (!hasMore || !nextCursor))) return;
    const cursor = direction === "next" ? nextCursor : pageCursors.current[targetPage - 1];
    if (direction === "previous" && targetPage > 1 && !cursor) return;
    const generation = ++requestGeneration.current;
    loadingPage.current = true; setPagePending(true); setPendingDirection(direction); setFailedDirection(null); setPageError("");
    try {
      const page = await fetchNotificationPage(requestOptions(filter, cursor ?? undefined));
      if (generation !== requestGeneration.current) return;
      setItems(page.notifications); setCurrentPage(targetPage); setNextCursor(page.nextCursor); setHasMore(page.hasMore);
      pageCursors.current[targetPage - 1] = cursor;
      pageCursors.current[targetPage] = page.nextCursor;
      pageCursors.current.length = targetPage + 1;
    } catch (failure) {
      if (generation === requestGeneration.current) { setFailedDirection(direction); setPageError(failure instanceof Error ? failure.message : "This page could not be loaded. Try again."); }
    } finally {
      if (generation === requestGeneration.current) { loadingPage.current = false; setPagePending(false); setPendingDirection(null); }
    }
  }, [currentPage, error, filter, hasMore, loading, nextCursor, requestOptions]);

  async function openNotification(notification: NotificationDTO) {
    if (!notification.readAt) {
      setBusyId(notification.id);
      try {
        await markNotificationRead(notification.id);
        setItems((current) => filter === "unread" ? current.filter((item) => item.id !== notification.id) : current.map((item) => item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item));
        if (filter === "unread") setReloadToken((token) => token + 1);
        ignoreOwnChangeEvent.current = true; notifyStateChanged();
        void refreshUnreadCount();
      } catch (failure) { toast({ kind: "error", title: "Couldn’t update this notification", message: failure instanceof Error ? failure.message : "It will stay unread. Try again." }); return; }
      finally { setBusyId(null); }
    }
    if (notification.target) router.push(notification.target);
  }

  async function markRead(notification: NotificationDTO) {
    if (busyId === notification.id) return;
    setBusyId(notification.id);
    try {
      await markNotificationRead(notification.id);
      setItems((current) => filter === "unread" ? current.filter((item) => item.id !== notification.id) : current.map((item) => item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item));
      if (filter === "unread") setReloadToken((token) => token + 1);
      ignoreOwnChangeEvent.current = true; notifyStateChanged();
      void refreshUnreadCount();
    } catch (failure) { toast({ kind: "error", title: "Couldn’t update this notification", message: failure instanceof Error ? failure.message : "Try again." }); }
    finally { setBusyId(null); }
  }

  async function markAll() {
    if (savingAll || unreadCount === null || unreadCount === 0) return;
    setSavingAll(true);
    try {
      await markAllNotificationsRead();
      const readAt = new Date().toISOString();
      if (filter === "unread") { setItems([]); setCurrentPage(1); setNextCursor(null); setHasMore(false); pageCursors.current = [null]; }
      else setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? readAt })));
      ignoreOwnChangeEvent.current = true; notifyStateChanged();
      void refreshUnreadCount();
    } catch (failure) { toast({ kind: "error", title: "Couldn’t mark notifications as read", message: failure instanceof Error ? failure.message : "Try again." }); }
    finally { setSavingAll(false); }
  }

  const groupedItems = useMemo(() => {
    const now = new Date(); const groups = new Map<string, NotificationDTO[]>();
    for (const item of items) { const label = getDateLabel(item.createdAt, studyTimezone, now); groups.set(label, [...(groups.get(label) ?? []), item]); }
    return ["Today", "Yesterday", "Earlier"].flatMap((label) => groups.has(label) ? [[label, groups.get(label)!] as const] : []);
  }, [items, studyTimezone]);
  const scrollToInbox = () => { setFilter("unread"); inboxRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const canMarkAll = unreadCount !== null && unreadCount > 0;
  const retryPage = () => pageError && failedDirection ? void navigatePage(failedDirection) : undefined;

  return <div className="mx-auto w-full min-w-0 space-y-5 p-4 sm:space-y-6 sm:p-6 xl:px-6 xl:py-7">
    <AbiiPageHero variant="notifications" headingId="notifications-hero-title" eyebrow={<p>Your learning updates</p>} title={<h1 className="abii-hero-heading">A little update, <span className="abii-hero-emphasis">just for you!</span></h1>} description={<p>Stay up to date with reminders and achievements.</p>} mascotSrc="/dashboard-hero/notifications.png" mascotAlt="Abii sharing learning updates" priority />
    <div className="grid min-w-0 grid-cols-1 items-stretch gap-3 lg:grid-cols-12 lg:gap-4">
      <aside aria-label="Notification summary and guide" className="contents lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:flex lg:min-h-full lg:min-w-0 lg:flex-col lg:gap-4">
        <ScrollReveal className="order-1 col-span-full min-w-0 lg:order-none"><section aria-label="Unread notifications summary" className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-secondary-surface p-4 sm:p-5">
          <div className="flex items-start gap-3"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface text-primary"><Bell className="size-5"/></span><div className="min-w-0"><h2 className="text-base font-semibold text-foreground sm:text-lg">Unread Notifications</h2><p className="mt-1 text-xs leading-5 text-muted">{unreadCountStatus === "unavailable" ? "Unread count unavailable" : unreadCount === 0 ? "You're all caught up." : "Updates waiting for you."}</p></div></div>
          <p aria-label="Unread notification count" aria-live="polite" className="mt-3 text-4xl font-bold leading-none tracking-[-0.03em] tabular-nums text-foreground sm:text-5xl">{unreadCountStatus === "available" ? new Intl.NumberFormat().format(unreadCount ?? 0) : "—"}</p>
          <Button type="button" variant="outline" onClick={scrollToInbox} className="mt-auto min-h-11 w-full">View Unread</Button>
        </section></ScrollReveal>
        <ScrollReveal className="order-3 col-span-full min-w-0 lg:order-none"><section id="notification-preferences" className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"><div className="flex items-start gap-3"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary-surface text-primary"><Settings2 className="size-5"/></span><div className="min-w-0"><h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">Your Preferences</h2><p className="mt-1 text-sm leading-5 text-muted">Choose the reminders and learning updates you receive.</p></div></div><p className="flex items-start gap-2 rounded-xl bg-background p-3 text-xs leading-5 text-muted"><ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary"/><span>Account and security updates are always enabled.</span></p><Link href="/settings#notification-preferences" className={buttonClassNames({ variant: "primary", className: "w-full" })}>Manage Preferences</Link></section></ScrollReveal>
        <ScrollReveal className="order-4 col-span-full min-w-0 lg:order-none lg:flex-1"><section data-notification-category-guide="" className="flex h-full min-h-0 min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5"><h2 className="shrink-0 text-base font-semibold text-foreground">What&apos;s in your inbox?</h2><div className="mt-4 grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-rows-[repeat(4,minmax(min-content,1fr))] lg:gap-3">
          {categoryGuide.map(({ title, text, Icon }, index) => <StaggerItem key={title} index={index} className="flex min-h-0 min-w-0 items-center gap-3 rounded-xl bg-background p-3"><span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary-surface text-primary"><Icon className="size-[18px]"/></span><div className="min-w-0"><h3 className="text-sm font-semibold text-foreground">{title}</h3><p className="break-words text-xs leading-5 text-muted">{text}</p></div></StaggerItem>)}
        </div></section></ScrollReveal>
      </aside>
      <ScrollReveal className="order-2 col-span-full min-w-0 lg:order-none lg:col-span-8 lg:col-start-1 lg:row-start-1 lg:flex"><section ref={inboxRef} aria-label="Notification history" className="flex min-w-0 flex-1 scroll-mt-4 flex-col overflow-hidden rounded-2xl border border-border bg-surface">
        <header className="flex min-w-0 flex-col gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="min-w-0"><h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">Your Notifications</h2><p className="mt-1 text-sm leading-5 text-muted">Learning updates and reminders, all in one place.</p></div><div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end"><span className="text-xs tabular-nums text-muted" aria-live="polite">{unreadCountStatus === "loading" ? "Unread count loading" : unreadCountStatus === "unavailable" ? "Unread count unavailable" : `${unreadCount} unread`}</span><button type="button" aria-label="Mark all notifications in your inbox as read" disabled={unreadCountStatus !== "available" || !canMarkAll || savingAll} onClick={() => void markAll()} title="Marks all notifications in your inbox as read" className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs font-semibold text-primary hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:cursor-not-allowed disabled:opacity-50"><CheckCheck className="size-4" aria-hidden="true"/>{savingAll ? "Updating…" : "Mark all as read"}</button></div></header>
        <div role="group" aria-label="Notification filters" className="flex min-w-0 gap-1 overflow-x-auto border-b border-border px-3 py-2 [scrollbar-width:thin]">{NOTIFICATION_FILTERS.map((option) => <button key={option.id} type="button" aria-pressed={filter === option.id} onClick={() => setFilter(option.id)} className={`min-h-10 shrink-0 rounded-xl px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover ${filter === option.id ? "bg-secondary-surface text-primary" : "text-muted hover:bg-background"}`}>{option.label}</button>)}</div>
        {loading ? <ListSkeleton/> : error ? <div className="flex min-h-[250px] flex-1 flex-col items-center justify-center px-5 py-12 text-center"><p role="alert" className="text-sm text-error-text">{error}</p><button type="button" onClick={() => void loadFirstPage()} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold text-primary hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"><RefreshCw className="size-4" aria-hidden="true"/>Try again</button></div>
          : items.length === 0 ? <EmptyState filter={filter} onViewAll={() => setFilter("all")}/>
            : <div aria-busy={pagePending} className="flex-1">{groupedItems.map(([label, rows]) => <section key={label} aria-label={label}><h3 className="border-b border-border bg-background px-4 py-2.5 text-xs font-semibold text-muted">{label}</h3><div className="divide-y divide-border">{rows.map((notification) => <NotificationItem key={notification.id} notification={notification} reveal busy={busyId === notification.id} onOpen={(item) => void openNotification(item)} onMarkRead={(item) => void markRead(item)}/>)}</div></section>)}{pagePending && <div role="status" className="border-t border-border px-4 py-2 text-center text-xs text-muted">Loading {pendingDirection === "next" ? "next" : "previous"} page…</div>}</div>}
        {pageError && <div className="mx-4 my-3 rounded-xl bg-error-bg px-3 py-2.5 text-sm text-error-text" role="alert"><p>{pageError}</p><button type="button" onClick={retryPage} className="mt-1 min-h-10 font-semibold underline underline-offset-2">Try again</button></div>}
        <LearnerPagination currentPage={currentPage} itemCount={loading || error ? undefined : items.length} itemLabel="notifications" hasPrevious={currentPage > 1} hasNext={hasMore && Boolean(nextCursor)} pending={pagePending || loading} onPrevious={() => void navigatePage("previous")} onNext={() => void navigatePage("next")}/>
      </section></ScrollReveal>
    </div>
  </div>;
}
