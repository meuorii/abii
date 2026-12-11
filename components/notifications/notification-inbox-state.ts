import type { NotificationGroup } from "../../lib/notifications/contracts";
import type { NotificationFilter } from "./notification-display";
import { NOTIFICATION_PAGE_SIZE, NOTIFICATION_PANEL_WIDTH, RECENT_VISIBLE_ROWS } from "./notification-layout";

const filterGroups: Partial<Record<NotificationFilter, NotificationGroup>> = {
  reminders: "reminders", achievements: "achievements", system: "system",
};

export function notificationPageOptions(filter: NotificationFilter, cursor?: string) {
  return {
    limit: NOTIFICATION_PAGE_SIZE,
    ...(filter === "unread" ? { unreadOnly: true } : {}),
    ...(filterGroups[filter] ? { group: filterGroups[filter] } : {}),
    ...(filter === "progress" ? { type: "weekly_progress" as const } : {}),
    ...(cursor ? { cursor } : {}),
  };
}

export function recentRowsHeight(rowHeights: number[], availableHeight: number) {
  if (!rowHeights.length) return null;
  return Math.min(rowHeights.slice(0, RECENT_VISIBLE_ROWS).reduce((sum, height) => sum + height, 0), Math.max(0, availableHeight));
}

export function notificationPanelPosition(viewportWidth: number, viewportHeight: number, anchor: { bottom: number; right: number }, safeBottom: number) {
  const mobile = viewportWidth < 640;
  const top = mobile ? Math.max(8, Math.min(84, viewportHeight - 220)) : Math.max(8, Math.min(anchor.bottom + 8, viewportHeight - 260));
  const bottom = mobile ? (viewportHeight >= 400 ? 80 : 8) + safeBottom : 24;
  const panelWidth = Math.min(NOTIFICATION_PANEL_WIDTH, viewportWidth - 16);
  const right = Math.max(8, Math.min(viewportWidth - anchor.right, viewportWidth - panelWidth - 8));
  return { top, right, maxHeight: Math.max(0, Math.min(680, viewportHeight - top - bottom)) };
}
