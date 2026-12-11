import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fetchNotificationPage, markAllNotificationsRead, markNotificationRead } from "../components/notifications/notification-client";
import { notificationPageOptions, notificationPanelPosition, recentRowsHeight } from "../components/notifications/notification-inbox-state";
import { compile } from "tailwindcss";
import { notificationLayout, NOTIFICATION_PAGE_SIZE, RECENT_NOTIFICATION_LIMIT } from "../components/notifications/notification-layout";

test("all six filters retain the existing server query and six-item cursor", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async (url: RequestInfo | URL) => {
    assert.match(String(url), /^\/api\/notifications\?/);
    return Response.json({ notifications: [], nextCursor: null, hasMore: false });
  });
  const filters = {
    all: "", unread: "&unread=true", reminders: "&group=reminders",
    achievements: "&group=achievements", progress: "&type=weekly_progress", system: "&group=system",
  } as const;
  for (const [filter, query] of Object.entries(filters) as [keyof typeof filters, string][]) {
    await fetchNotificationPage(notificationPageOptions(filter, "next-page"));
    assert.equal(fetch.mock.calls.at(-1)?.arguments[0], "/api/notifications?limit=6&cursor=next-page" + query);
  }
  assert.equal(NOTIFICATION_PAGE_SIZE, 6);
  await fetchNotificationPage({ limit: RECENT_NOTIFICATION_LIMIT });
  assert.equal(fetch.mock.calls.at(-1)?.arguments[0], "/api/notifications?limit=9");
});

test("read requests retain failure and whole-inbox no-op semantics", async (t) => {
  const id = "a".repeat(24);
  const fetch = t.mock.method(globalThis, "fetch", async (url: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(init?.method, "PATCH");
    return String(url).endsWith("/read-all") ? Response.json({ modifiedCount: 0 }) :
      Response.json({ error: "Notification not found." }, { status: 404 });
  });
  await assert.rejects(markNotificationRead(id), /Notification not found/);
  assert.equal(await markAllNotificationsRead(), 0);
  assert.deepEqual(fetch.mock.calls.map(({ arguments: args }) => args), [
    ["/api/notifications/" + id, { method: "PATCH" }],
    ["/api/notifications/read-all", { method: "PATCH" }],
  ]);
});

test("the recent viewport ends at the third row and fits sparse and short layouts", () => {
  const rows = [76.5, 108.25, 83, 95, 92];
  assert.equal(recentRowsHeight(rows, 500), 267.75);
  assert.equal(recentRowsHeight(rows.slice(0, 2), 500), 184.75);
  assert.equal(recentRowsHeight(rows, 160), 160);
  assert.equal(recentRowsHeight([], 500), null);
  const mobile = notificationPanelPosition(390, 810, { bottom: 124, right: 372 }, 0);
  assert.equal(mobile.top, 84);
  const compact = notificationPanelPosition(320, 290, { bottom: 124, right: 302 }, 8);
  assert.ok(compact.top + compact.maxHeight + 16 <= 290);
  assert.ok(320 - compact.right - 304 >= 8);
  const desktop = notificationPanelPosition(1024, 800, { bottom: 76, right: 420 }, 0);
  assert.ok(1024 - desktop.right - 440 >= 8);
});

test("all inbox surfaces reconcile confirmed read actions without fabricating timestamps", async () => {
  const [center, bell, provider, row, layout] = await Promise.all([
    readFile("components/notifications/notification-center.tsx", "utf8"),
    readFile("components/notifications/notification-bell.tsx", "utf8"),
    readFile("components/notifications/notification-context.tsx", "utf8"),
    readFile("components/notifications/notification-item.tsx", "utf8"),
    readFile("components/notifications/notification-layout.ts", "utf8"),
  ]);
  assert.match(provider, /await markNotificationRead[\s\S]*?if \(explicit\) toast/);
  assert.match(provider, /if \(modifiedCount > 0\) toast/);
  assert.match(provider, /acceptedReadIds\.current\.has/);
  for (const source of [center, bell]) {
    assert.match(source, /markRead\(notification, !notification\.target\)/);
    assert.doesNotMatch(source, /onMarkRead/);
    assert.match(source, /abii:notifications-changed/);
    assert.doesNotMatch(source, /readAt:\s*(?:new Date|readAt)/);
  }
  assert.match(center, /generation !== requestGeneration\.current/);
  assert.match(center, /pageCursors\.current/);
  assert.doesNotMatch(center, /<aside|categoryGuide|View Unread/);
  assert.match(bell, /requestRef\.current === requestId/);
  assert.match(bell, /\[180, 300, 420\]/);
  assert.match(bell, /getBoundingClientRect\(\)\.height/);
  assert.match(bell, /resizeObserver\?\.disconnect/);
  assert.match(row, /!compact && .*NOTIFICATION_CATEGORY/);
  assert.match(layout, /filters: "[^"]*flex-nowrap[^"]*overflow-x-auto/);
  assert.match(layout, /filter: "[^"]*border-b-\[3px\]/);
});

test("V3.1 rows use a white surface, branded icon geometry, and one activation control", async () => {
  const [row, layout, skeleton] = await Promise.all([
    readFile("components/notifications/notification-item.tsx", "utf8"),
    readFile("components/notifications/notification-layout.ts", "utf8"),
    readFile("components/notifications/notification-inbox-skeleton.tsx", "utf8"),
  ]);
  assert.match(row, /className="notification-item bg-surface"/);
  assert.match(row, /<Icon[^>]*text-primary/);
  assert.match(row, /layout\.indicator[^]*?\{unread &&/);
  assert.match(row, /notification\.target \? <a[\s\S]*?:\s*unread \? <button[\s\S]*?:\s*<div/);
  assert.doesNotMatch(row, /onMarkRead|<Check\b|line-clamp|notification-accent/);
  assert.match(layout, /rowIcon: "[^"]*bg-secondary-surface/);
  assert.match(layout, /inboxIcon: "size-11 rounded-xl md:size-12 md:rounded-\[14px\] xl:size-14 xl:rounded-2xl"/);
  assert.match(layout, /compactIcon: "size-11 rounded-\[14px\]"/);
  assert.match(layout, /panel: "[^"]*440px[^"]*rounded-3xl/);
  assert.match(skeleton, /layout\.indicator/);
  assert.doesNotMatch(skeleton, /layout\.iconButton[^]*?<SkeletonBlock className="size-4/);
});

test("inbox elevation keeps a stationary hit area and gates motion by pointer and preference", async () => {
  const [row, center, dropdown, skeleton] = await Promise.all([
    readFile("components/notifications/notification-item.tsx", "utf8"),
    readFile("components/notifications/notification-center.tsx", "utf8"),
    readFile("components/notifications/notification-bell.tsx", "utf8"),
    readFile("components/notifications/notification-inbox-skeleton.tsx", "utf8"),
  ]);
  const { inboxAction, inboxActionSurface, inboxActionIcon } = notificationLayout;
  const utilities = await compile("@theme { --color-surface: #fff; --color-primary-active: #D9547D; --ease-out: cubic-bezier(0, 0, 0.2, 1); } @tailwind utilities;");
  const css = utilities.build([inboxAction, inboxActionSurface, inboxActionIcon].join(" ").split(/\s+/));
  assert.match(css, /background-color: var\(--color-surface\)/);
  assert.match(css, /pointer-events: none/);
  assert.match(css, /\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)/);
  assert.match(css, /\(prefers-reduced-motion: no-preference\)/);
  assert.match(css, /\(prefers-reduced-motion: reduce\)/);
  assert.match(css, /transition-duration: 200ms/);
  assert.match(css, /--tw-shadow: 0 6px 20px var\(--tw-shadow-color, rgba\(48,\s*38,\s*43,\s*0\.08\)\)/);
  assert.match(css, /transition-timing-function: var\(--ease-out\)/);
  assert.doesNotMatch(css, /background-color: var\(--color-surface-hover\)/);
  assert.match(css, /--tw-translate-y: calc\(2px \* -1\)|--tw-translate-y: -2px/);
  assert.match(css, /scale: 1\.06/);
  assert.match(css, /scale: 0\.99/);
  assert.match(row, /!compact && \(unread \? !readLocked : Boolean\(notification\.target\)\)/);
  assert.match(row, /compact \? content : <span className=\{[^\n]+layout\.inboxActionSurface/);
  assert.match(center, /<StaggerItem[^>]+preserveShownOnReconfigure[^>]*>\s*<NotificationItem/);
  assert.match(dropdown, /<NotificationItem[^>]+\bcompact\b/);
  assert.doesNotMatch(skeleton, /inboxAction/);
});
