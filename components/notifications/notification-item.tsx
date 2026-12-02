"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { SkeletonBlock } from "@/components/ui/skeleton";
import type { NotificationDTO } from "@/lib/notifications/contracts";
import { NOTIFICATION_CATEGORY, NOTIFICATION_PRESENTATION } from "./notification-display";
import { StaggerItem } from "@/components/motion/scroll-reveal";

function initialTimestamp(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(date);
}
function relativeTimestamp(value: string, now: number): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const seconds = Math.round((date.getTime() - now) / 1000);
  const absolute = Math.abs(seconds);
  const unit: Intl.RelativeTimeFormatUnit = absolute < 60 ? "second" : absolute < 3600 ? "minute" : absolute < 86_400 ? "hour" : "day";
  const amount = unit === "second" ? seconds : unit === "minute" ? Math.round(seconds / 60) : unit === "hour" ? Math.round(seconds / 3600) : Math.round(seconds / 86_400);
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(amount, unit);
}

export function NotificationItem({ notification, compact = false, busy = false, reveal = false, onOpen, onMarkRead }: {
  notification: NotificationDTO;
  compact?: boolean;
  busy?: boolean;
  reveal?: boolean;
  onOpen: (notification: NotificationDTO) => void;
  onMarkRead: (notification: NotificationDTO) => void;
}) {
  const Icon = NOTIFICATION_PRESENTATION[notification.type].icon;
  const unread = !notification.readAt;
  const content = <>
    <span className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1"><span className={`min-w-0 flex-1 break-words text-[13px] leading-5 text-foreground ${unread ? "font-semibold" : "font-medium"}`}>{notification.title}</span><time dateTime={notification.createdAt} title={`${new Date(notification.createdAt).toLocaleString("en", { timeZone: "UTC" })} UTC`} className="shrink-0 text-[10px] tabular-nums text-muted" suppressHydrationWarning><Timestamp value={notification.createdAt} initial={initialTimestamp(notification.createdAt)}/></time></span>
    <span className={`mt-1 block break-words text-xs leading-[1.5] text-muted ${compact ? "line-clamp-2" : "whitespace-pre-wrap"}`}>{notification.message}</span>
    <span className="mt-2 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1"><span className="rounded-full bg-secondary-surface px-2 py-0.5 text-[10px] font-medium text-primary">{NOTIFICATION_CATEGORY[notification.type]}</span>{unread ? <span className="sr-only">Unread</span> : <span className="text-[10px] text-muted">Read</span>}</span>
  </>;
  const row = <article data-notification-id={notification.id} data-notification-type={notification.type} className={`notification-item flex min-w-0 items-start gap-3 px-3 py-3.5 sm:px-4 ${unread ? "bg-background" : "bg-surface"}`}>
    <span aria-hidden="true" className={`relative mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${unread ? "bg-secondary-surface text-primary" : "bg-background text-muted"}`}><Icon className="size-[17px]" strokeWidth={1.9}/></span>
    {notification.target ? <a href={notification.target} onClick={(event) => { event.preventDefault(); onOpen(notification); }} className="min-w-0 flex-1 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2">{content}</a>
      : unread ? <button type="button" onClick={() => onOpen(notification)} className="min-w-0 flex-1 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2">{content}</button>
        : <div className="min-w-0 flex-1">{content}</div>}
    <div className="flex shrink-0 flex-col items-center gap-2 pt-1">{unread && <span aria-hidden="true" className="size-2 rounded-full bg-primary"/>}{unread && <button type="button" aria-label={`Mark ${notification.title} as read`} disabled={busy} onClick={() => onMarkRead(notification)} className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-secondary-surface hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-50"><Check aria-hidden="true" className="size-4"/></button>}</div>
  </article>;
  return reveal ? <StaggerItem className="min-w-0">{row}</StaggerItem> : row;
}

export function NotificationItemSkeleton({ compact = false }: { compact?: boolean }) {
  return <div aria-hidden="true" className={`flex min-w-0 items-start gap-3 px-3 py-3.5 sm:px-4 ${compact ? "border-b border-border" : "border-b border-border"}`}><SkeletonBlock className="mt-0.5 size-9 shrink-0 rounded-xl"/><div className="min-w-0 flex-1 space-y-2"><SkeletonBlock className="h-3.5 w-2/5 max-w-full rounded"/><SkeletonBlock className="h-3 w-4/5 max-w-full rounded"/><SkeletonBlock className="h-3 w-2/3 max-w-full rounded"/><SkeletonBlock className="h-4 w-16 rounded-full"/></div><SkeletonBlock className="size-9 shrink-0 rounded-lg"/></div>;
}

function Timestamp({ value, initial }: { value: string; initial: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); }, [value]);
  return <>{now === null ? initial : relativeTimestamp(value, now)}</>;
}
