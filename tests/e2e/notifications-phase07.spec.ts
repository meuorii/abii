import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

async function finishMotion(page: import("@playwright/test").Page) {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity).map((animation) => animation.finished.catch(() => undefined))));
}

test("@phase7 notifications center, filters, shared header panel, and responsive layouts work with isolated data", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  const fixture = await readFixture();
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  learnerPage.on("pageerror", (error) => pageErrors.push(error.message));
  learnerPage.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });
  await learnerPage.context().clearCookies();
  await learnerPage.context().addCookies([{ name: "abii_session", value: fixture.notificationToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);

  await learnerPage.setViewportSize({ width: 1440, height: 1050 });
  await waitForLearnerRoute(learnerPage, "/notifications");
  await expect(learnerPage.getByRole("heading", { name: "A little update, just for you!" })).toBeVisible();
  await expect(learnerPage.getByRole("heading", { name: "Your Notifications" })).toBeVisible();
  await expect(learnerPage.getByRole("heading", { name: "Your Preferences" })).toBeVisible();
  await expect(learnerPage.getByRole("heading", { name: "What's in your inbox?" })).toBeVisible();
  await expect(learnerPage.getByText("100", { exact: true })).toBeVisible();
  await expect(learnerPage.locator("main .abii-page-hero img")).toHaveAttribute("src", /notifications\.png/);
  const inbox = learnerPage.locator("section[aria-label='Notification history']");
  const stat = learnerPage.locator("section[aria-label='Unread notifications summary']");
  const sidebar = learnerPage.locator("aside[aria-label='Notification summary and guide']");
  const inboxBounds = await inbox.boundingBox();
  const statBounds = await stat.boundingBox();
  expect(inboxBounds).not.toBeNull(); expect(statBounds).not.toBeNull();
  expect(statBounds!.x).toBeGreaterThan(inboxBounds!.x + inboxBounds!.width);
  expect(inboxBounds!.width / statBounds!.width).toBeGreaterThan(1.7);
  expect(inboxBounds!.width / statBounds!.width).toBeLessThan(2.3);
  expect(await sidebar.getByRole("heading", { name: "Your Preferences" }).isVisible()).toBe(true);
  expect(await sidebar.getByRole("heading", { name: "What's in your inbox?" }).isVisible()).toBe(true);
  const guide = sidebar.locator("[data-notification-category-guide]");
  const guideBounds = await guide.boundingBox();
  const pagination = inbox.getByRole("navigation", { name: "Pagination" });
  const pageFooterBounds = await pagination.boundingBox();
  expect(guideBounds).not.toBeNull(); expect(pageFooterBounds).not.toBeNull();
  expect(Math.abs(guideBounds!.y + guideBounds!.height - (inboxBounds!.y + inboxBounds!.height))).toBeLessThan(2);
  expect(Math.abs(pageFooterBounds!.y + pageFooterBounds!.height - (inboxBounds!.y + inboxBounds!.height))).toBeLessThan(2);
  const guideRows = guide.locator(".grid > div");
  await expect(guideRows).toHaveCount(4);
  const guideRowBounds = await guideRows.evaluateAll((rows) => rows.map((row) => { const { x, y, width, height } = row.getBoundingClientRect(); return { x, y, width, height }; }));
  expect(Math.max(...guideRowBounds.map((row) => row.height)) - Math.min(...guideRowBounds.map((row) => row.height))).toBeLessThan(2);
  const guideTextPositions = await guideRows.evaluateAll((rows) => rows.map((row) => ({ icon: row.querySelector("span")!.getBoundingClientRect().x, text: row.querySelector("div")!.getBoundingClientRect().x })));
  expect(new Set(guideTextPositions.map((row) => row.icon)).size).toBe(1);
  expect(new Set(guideTextPositions.map((row) => row.text)).size).toBe(1);

  for (const label of ["All", "Unread", "Reminders", "Achievements", "Progress", "System"]) {
    const filter = inbox.getByRole("button", { name: label, exact: true });
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
  }
  const progressResponse = learnerPage.waitForResponse((response) => response.url().includes("/api/notifications?") && response.url().includes("type=weekly_progress"));
  await inbox.getByRole("button", { name: "Progress", exact: true }).click();
  await progressResponse;
  await expect(inbox.locator("[data-notification-type='weekly_progress']").first()).toBeVisible();
  await expect(inbox.locator("[data-notification-type]:not([data-notification-type='weekly_progress'])")).toHaveCount(0);

  const types = ["flashcards_due", "study_streak", "badge_unlocked", "unfinished_quiz", "daily_study_reminder", "weekly_progress", "study_inactivity", "account_security", "whats_new", "quiz_milestone"];
  for (const type of types) {
    const result = await learnerPage.evaluate(async (notificationType) => {
      const response = await fetch(`/api/notifications?type=${notificationType}&limit=2`);
      return { status: response.status, data: await response.json() as { notifications?: { type: string }[] } };
    }, type);
    expect(result.status).toBe(200);
    expect(result.data.notifications?.every((notification) => notification.type === type)).toBe(true);
  }

  await inbox.getByRole("button", { name: "Achievements", exact: true }).click();
  await expect(inbox.locator("[data-notification-id]")).toHaveCount(6);
  await expect(pagination.getByRole("button", { name: "Next page" })).toBeDisabled();
  await expect(pagination.getByRole("button", { name: "Previous page" })).toBeDisabled();
  await inbox.getByRole("button", { name: "All", exact: true }).click();
  await expect(inbox.locator("[data-notification-id]")).toHaveCount(6);
  await expect(pagination.getByText("Page 1", { exact: true })).toBeVisible();
  await expect(pagination.getByText("6 notifications on this page", { exact: true })).toBeVisible();
  await expect(pagination.getByRole("button", { name: "Previous page" })).toBeDisabled();
  await expect(pagination.getByRole("button", { name: "Next page" })).toBeEnabled();
  const firstPageIds = await inbox.locator("[data-notification-id]").evaluateAll((rows) => rows.map((row) => row.getAttribute("data-notification-id")));
  let cursorFailures = 0;
  await learnerPage.route((url) => url.pathname === "/api/notifications" && url.searchParams.has("cursor"), async (route) => {
    cursorFailures += 1;
    expect(route.request().url()).toContain("limit=6");
    if (cursorFailures === 1) await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "Synthetic pagination failure." }) });
    else await route.continue();
  });
  await pagination.getByRole("button", { name: "Next page" }).click();
  await expect(inbox.getByRole("alert")).toContainText("Synthetic pagination failure.");
  await expect(pagination.getByText("Page 1", { exact: true })).toBeVisible();
  await expect(inbox.locator("[data-notification-id]")).toHaveCount(6);
  await inbox.getByRole("button", { name: "Try again" }).click();
  await expect(pagination.getByText("Page 2", { exact: true })).toBeVisible();
  await expect(inbox.locator("[data-notification-id]")).toHaveCount(6);
  const secondPageIds = await inbox.locator("[data-notification-id]").evaluateAll((rows) => rows.map((row) => row.getAttribute("data-notification-id")));
  expect(secondPageIds).not.toEqual(firstPageIds);
  expect(secondPageIds.some((id) => firstPageIds.includes(id))).toBe(false);
  await expect(pagination.getByRole("button", { name: "Previous page" })).toBeEnabled();
  await pagination.getByRole("button", { name: "Previous page" }).click();
  await expect(pagination.getByText("Page 1", { exact: true })).toBeVisible();
  expect(await inbox.locator("[data-notification-id]").evaluateAll((rows) => rows.map((row) => row.getAttribute("data-notification-id")))).toEqual(firstPageIds);
  await pagination.getByRole("button", { name: "Next page" }).click();
  await expect(pagination.getByText("Page 2", { exact: true })).toBeVisible();
  await learnerPage.unrouteAll();

  await learnerPage.locator("main .abii-page-hero").scrollIntoViewIfNeeded();
  await learnerPage.evaluate(() => { const main = document.querySelector("main[data-authenticated-motion]"); if (main) main.scrollTop = 0; });
  await finishMotion(learnerPage);
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase07-pagination-desktop.png", fullPage: true });
  await inbox.getByRole("button", { name: "Progress", exact: true }).click();
  await expect(pagination.getByText("Page 1", { exact: true })).toBeVisible();
  await expect(inbox.locator("[data-notification-id]")).toHaveCount(6);
  await pagination.getByRole("button", { name: "Next page" }).click();
  await expect(pagination.getByText("Page 2", { exact: true })).toBeVisible();
  await expect(inbox.locator("[data-notification-id]")).toHaveCount(4);
  await expect(pagination.getByRole("button", { name: "Next page" })).toBeDisabled();
  await expect(pagination.getByRole("button", { name: "Previous page" })).toBeEnabled();
  await pagination.scrollIntoViewIfNeeded();
  await finishMotion(learnerPage);
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase07-pagination-last-page.png" });
  await inbox.getByRole("button", { name: "All", exact: true }).click();
  await expect(pagination.getByText("Page 1", { exact: true })).toBeVisible();
  await learnerPage.unrouteAll();

  const bell = learnerPage.getByRole("button", { name: "Notifications, 100 unread" });
  await bell.click();
  const panel = learnerPage.getByRole("region", { name: "Recent notifications" });
  await expect(panel).toBeVisible();
  await expect(panel.locator(".notification-item")).toHaveCount(5);
  await expect(panel.getByRole("link", { name: /View all notifications/i })).toBeVisible();
  await expect(panel.getByRole("link", { name: /Manage notification preferences/i })).toBeVisible();
  await learnerPage.keyboard.press("Escape");
  await expect(bell).toBeFocused();

  await learnerPage.setViewportSize({ width: 1440, height: 1600 });
  await learnerPage.evaluate(() => { const main = document.querySelector("main[data-authenticated-motion]"); if (main) main.scrollTop = 0; });
  await finishMotion(learnerPage);
  await bell.click();
  await expect(panel).toBeVisible();
  await expect(panel.locator(".notification-item")).toHaveCount(5);
  await finishMotion(learnerPage);
  await panel.getByRole("button", { name: "Close recent notifications" }).click();
  await learnerPage.setViewportSize({ width: 390, height: 1200 });
  await pagination.scrollIntoViewIfNeeded();
  await finishMotion(learnerPage);
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase07-pagination-mobile.png" });
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await learnerPage.getByRole("button", { name: /Notifications/ }).click();
  await expect(panel).toBeVisible();
  await expect(panel.locator(".notification-item")).toHaveCount(5);
  const panelBounds = await panel.boundingBox();
  expect(panelBounds).not.toBeNull();
  expect(panelBounds!.x).toBeGreaterThanOrEqual(0);
  expect(panelBounds!.x + panelBounds!.width).toBeLessThanOrEqual(390);
  expect(panelBounds!.y + panelBounds!.height).toBeLessThanOrEqual(844 - 64);
  await finishMotion(learnerPage);
  await panel.getByRole("button", { name: "Close recent notifications" }).click();
  await expect(learnerPage.getByRole("button", { name: /Notifications/ })).toBeFocused();

  const firstRow = inbox.locator("[data-notification-id]").first();
  await firstRow.getByRole("button", { name: /Mark .* as read/ }).click();
  await expect(stat.getByText("99", { exact: true })).toBeVisible();
  await expect(firstRow.getByText("Read", { exact: true })).toBeVisible();
  await expect(learnerPage.getByRole("button", { name: "Notifications, 99 unread" })).toBeVisible();
  await pagination.getByRole("button", { name: "Next page" }).click();
  await expect(pagination.getByText("Page 2", { exact: true })).toBeVisible();
  const targetlessItem = inbox.locator("[data-notification-type='whats_new']").first();
  await expect(targetlessItem.locator("a")).toHaveCount(0);
  await expect(targetlessItem.getByRole("button").first()).toBeVisible();

  await learnerPage.getByRole("button", { name: "Unread", exact: true }).click();
  await expect(pagination.getByText("Page 1", { exact: true })).toBeVisible();
  await pagination.getByRole("button", { name: "Next page" }).click();
  await expect(pagination.getByText("Page 2", { exact: true })).toBeVisible();
  const unreadPageRow = inbox.locator("[data-notification-id]").first();
  await unreadPageRow.getByRole("button", { name: /Mark .* as read/ }).click();
  await expect(pagination.getByText("Page 1", { exact: true })).toBeVisible();
  await expect(inbox.locator("[data-notification-id]")).toHaveCount(6);
  await inbox.getByRole("button", { name: "Mark all notifications in your inbox as read" }).click();
  await expect(learnerPage.getByText("0", { exact: true })).toBeVisible();
  await expect(inbox.getByRole("heading", { name: "You're all caught up!" })).toBeVisible();
  await expect(inbox.getByText("You've read all your updates.")).toBeVisible();
  await expect(inbox.getByRole("button", { name: "Mark all notifications in your inbox as read" })).toBeDisabled();
  const caughtUpBell = learnerPage.getByRole("button", { name: "Notifications", exact: true });
  await expect(caughtUpBell).toBeVisible();
  await caughtUpBell.click();
  await expect(panel.getByText("You're all caught up")).toBeVisible();
  await expect(panel.locator(".notification-item")).toHaveCount(5);
  await panel.getByRole("button", { name: "Close recent notifications" }).click();
  await learnerPage.getByRole("link", { name: /Manage Notifications/ }).click();
  await expect(learnerPage).toHaveURL(/\/settings#notification-preferences/);
  await expect(learnerPage.locator("#notification-preferences")).toBeVisible();

  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await waitForLearnerRoute(learnerPage, "/notifications");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await learnerPage.setViewportSize({ width, height: 900 });
    await expect.poll(() => learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const heroHeight = await learnerPage.locator("main .abii-page-hero").evaluate((element) => element.getBoundingClientRect().height);
    expect(heroHeight).toBeGreaterThanOrEqual(width >= 1024 ? 280 : width >= 640 ? 240 : 180);
  }
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await expect(inbox.locator("[aria-label='Notification filters']")).toBeVisible();
  const filterRow = inbox.locator("[aria-label='Notification filters']");
  expect(await filterRow.evaluate((element) => getComputedStyle(element).flexWrap)).toBe("nowrap");
  const mobileStatBounds = await stat.boundingBox();
  const mobileInboxBounds = await inbox.boundingBox();
  const preferenceBounds = await learnerPage.getByRole("heading", { name: "Your Preferences" }).locator("xpath=..").boundingBox();
  expect(mobileStatBounds).not.toBeNull(); expect(mobileInboxBounds).not.toBeNull(); expect(preferenceBounds).not.toBeNull();
  expect(mobileStatBounds!.y).toBeLessThan(mobileInboxBounds!.y);
  expect(mobileInboxBounds!.y).toBeLessThan(preferenceBounds!.y);

  await learnerPage.context().clearCookies();
  await learnerPage.context().addCookies([{ name: "abii_session", value: fixture.emptyToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);
  let initialFailures = 0;
  await learnerPage.route((url) => url.pathname === "/api/notifications" && !url.searchParams.has("cursor"), async (route) => {
    initialFailures += 1;
    if (initialFailures === 1) await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "Synthetic initial fetch failure." }) });
    else await route.continue();
  });
  await waitForLearnerRoute(learnerPage, "/notifications");
  await expect(inbox.getByRole("alert")).toContainText("Synthetic initial fetch failure.");
  await inbox.getByRole("button", { name: "Try again" }).click();
  await expect(inbox.getByRole("heading", { name: "All caught up!" })).toBeVisible();
  await expect(inbox.getByText("Nothing new right now. Abii will keep your learning updates here.")).toBeVisible();
  await learnerPage.setViewportSize({ width: 390, height: 1500 });
  await learnerPage.evaluate(() => { const main = document.querySelector("main[data-authenticated-motion]"); if (main) main.scrollTop = 0; });
  await finishMotion(learnerPage);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors.filter((message) => !message.includes("503 (Service Unavailable)"))).toEqual([]);
  expect(consoleErrors.filter((message) => message.includes("503 (Service Unavailable)"))).toHaveLength(2);
});
