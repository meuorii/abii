"use client";

import { useEffect, useId, useState } from "react";
import type { NotificationDTO } from "@/lib/notifications/contracts";
import { NOTIFICATION_CATEGORY, NOTIFICATION_PRESENTATION } from "./notification-display";
import { notificationLayout as layout } from "./notification-layout";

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

export function NotificationItem({ notification, compact = false, busy = false, readLocked = false, onOpen }: {
  notification: NotificationDTO;
  compact?: boolean;
  busy?: boolean;
  readLocked?: boolean;
  onOpen: (notification: NotificationDTO) => void;
}) {
  const Icon = NOTIFICATION_PRESENTATION[notification.type].icon;
  const unread = !notification.readAt;
  const id = useId();
  const rowClass = layout.row + " " + (compact ? layout.compactRow : layout.inboxRow);
  const elevated = !compact && (unread ? !readLocked : Boolean(notification.target));
  const interactive = compact
    ? rowClass + " rounded-xl text-left hover:bg-surface-hover active:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-hover"
    : layout.inboxAction;
  const labelledBy = id + "-title " + id + "-state";
  const visibleWeight = unread ? "font-semibold" : "font-medium";
  const measuringWeight = unread ? "font-medium" : "font-semibold";
  const content = <>
    <span aria-hidden="true" className={layout.rowIcon + " " + (compact ? layout.compactIcon : layout.inboxIcon) + (elevated ? " " + layout.inboxActionIcon : "")}>
      <Icon className={compact ? "size-5 text-primary" : "size-5 text-primary md:size-6"} strokeWidth={1.9} />
    </span>
    <span className={elevated ? "pointer-events-auto min-w-0" : "min-w-0"}>
      <span className={(compact ? "text-sm" : layout.inboxTitle) + " grid leading-snug wrap-anywhere text-foreground"}>
        <span id={id + "-title"} className={"col-start-1 row-start-1 " + visibleWeight}>{notification.title}</span>
        {/* Reserve the larger line count across both title weights. */}
        <span aria-hidden="true" className={"invisible col-start-1 row-start-1 " + measuringWeight}>{notification.title}</span>
      </span>
      <span id={id + "-state"} className="sr-only">
        {unread ? (notification.target ? "Unread" : "Unread. Mark as read.") : "Read"}
      </span>
      <span id={id + "-message"} className={layout.message}>{notification.message}</span>
      <span className={layout.metadata}>
        {!compact && <><span>{NOTIFICATION_CATEGORY[notification.type]}</span><span aria-hidden="true">·</span></>}
        <time dateTime={notification.createdAt} title={new Date(notification.createdAt).toLocaleString("en", { timeZone: "UTC" }) + " UTC"} suppressHydrationWarning>
          <Timestamp value={notification.createdAt} initial={initialTimestamp(notification.createdAt)} />
        </time>
      </span>
    </span>
    <span aria-hidden="true" className={layout.indicator}>
      {unread && <span className={(compact ? layout.compactDot : layout.inboxDot) + " bg-primary"} />}
    </span>
  </>;
  // Keep the activation area stationary while the inbox reading surface lifts.
  const actionContent = compact ? content : <span className={rowClass + (elevated ? " " + layout.inboxActionSurface : "")}>{content}</span>;
  return <article data-notification-id={notification.id} data-notification-type={notification.type} aria-busy={busy || undefined}
    className="notification-item bg-surface">
    {notification.target ? <a href={notification.target} aria-disabled={unread && readLocked || undefined}
      aria-labelledby={labelledBy} aria-describedby={id + "-message"}
      onClick={(event) => { event.preventDefault(); if (!unread || !readLocked) onOpen(notification); }}
      className={interactive}>{actionContent}</a> :
      unread ? <button type="button" disabled={readLocked} aria-labelledby={labelledBy} aria-describedby={id + "-message"}
        onClick={() => onOpen(notification)} className={interactive}>{actionContent}</button> :
        <div className={rowClass}>{content}</div>}
  </article>;
}

function Timestamp({ value, initial }: { value: string; initial: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); }, [value]);
  return <>{now === null ? initial : relativeTimestamp(value, now)}</>;
}
