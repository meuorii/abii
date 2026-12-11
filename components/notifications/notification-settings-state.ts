import { isValidStudyTime, NOTIFICATION_TYPES, type NotificationPreferences, type NotificationType } from "../../lib/notifications/contracts";

export function notificationSettingsPatch(saved: NotificationPreferences, draft: NotificationPreferences) {
  const patch: { notifications?: Partial<Record<NotificationType, boolean>>; dailyStudyTime?: string } = {};
  const notifications: Partial<Record<NotificationType, boolean>> = {};
  for (const type of NOTIFICATION_TYPES) {
    if (type !== "account_security" && saved[type] !== draft[type]) notifications[type] = draft[type];
  }
  if (Object.keys(notifications).length) patch.notifications = notifications;
  if (draft.dailyStudyTime && isValidStudyTime(draft.dailyStudyTime) && saved.dailyStudyTime !== draft.dailyStudyTime) patch.dailyStudyTime = draft.dailyStudyTime;
  return patch;
}
