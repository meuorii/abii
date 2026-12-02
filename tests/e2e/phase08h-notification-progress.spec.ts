import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

test("@phase08h Progress reveals its five statistic cards with reduced-motion support", async ({ learnerPage }) => {
  test.setTimeout(90_000);
  await mkdir("docs/ABII_V2/evidence/phase08h", { recursive: true });
  await learnerPage.setViewportSize({ width: 1440, height: 1050 });
  await waitForLearnerRoute(learnerPage, "/progress");
  const stats = learnerPage.locator("section[aria-label='Learning statistics']");
  const cards = stats.locator("[data-motion-reveal='true']");
  await expect(cards).toHaveCount(5);
  for (const card of await cards.all()) {
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveCSS("opacity", "1");
  }
  await learnerPage.evaluate(() => { const main = document.querySelector<HTMLElement>("main[data-authenticated-motion]"); if (main) main.scrollTop = 0; });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08h/progress-1440.png", fullPage: true });

  await learnerPage.emulateMedia({ reducedMotion: "reduce" });
  await waitForLearnerRoute(learnerPage, "/progress");
  for (const card of await learnerPage.locator("section[aria-label='Learning statistics'] [data-motion-reveal='true']").all()) {
    await expect(card).toHaveCSS("opacity", "1");
  }
  await expect(learnerPage.locator("main[data-authenticated-motion]")).toBeVisible();
  await learnerPage.evaluate(() => { const main = document.querySelector<HTMLElement>("main[data-authenticated-motion]"); if (main) main.scrollTop = 0; });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08h/progress-reduced-motion.png", fullPage: true });
});

test("@phase08h Notification Center matches the 8/4 desktop layout and stays usable when narrow or empty", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  const fixture = await readFixture();
  await mkdir("docs/ABII_V2/evidence/phase08h", { recursive: true });
  await learnerPage.context().clearCookies();
  await learnerPage.context().addCookies([{ name: "abii_session", value: fixture.notificationToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);

  await learnerPage.setViewportSize({ width: 1440, height: 1050 });
  await waitForLearnerRoute(learnerPage, "/notifications");
  const inbox = learnerPage.locator("section[aria-label='Notification history']");
  const sidebar = learnerPage.locator("aside[aria-label='Notification summary and guide']");
  const unread = learnerPage.locator("section[aria-label='Unread notifications summary']");
  const unreadCount = unread.getByLabel("Unread notification count");
  await expect(unreadCount).toHaveText("100");
  await expect(unread).toHaveCSS("background-color", "rgb(255, 232, 239)");
  const unreadAction = unread.getByRole("button", { name: "View Unread" });
  await expect(unreadAction).toHaveClass(/w-full/);
  const inboxBounds = (await inbox.boundingBox())!;
  const sidebarBounds = (await sidebar.boundingBox())!;
  expect(inboxBounds.width / sidebarBounds.width).toBeGreaterThan(1.7);
  expect(inboxBounds.width / sidebarBounds.width).toBeLessThan(2.3);
  await expect(sidebar.getByRole("heading", { name: "Your Preferences" })).toBeVisible();
  const preferences = sidebar.locator("#notification-preferences");
  const manage = preferences.getByRole("link", { name: "Manage Preferences" });
  const preferencesBounds = (await preferences.boundingBox())!;
  const manageBounds = (await manage.boundingBox())!;
  expect(Math.abs(preferencesBounds.y + preferencesBounds.height - (manageBounds.y + manageBounds.height))).toBeLessThan(24);
  const guide = sidebar.locator("[data-notification-category-guide]");
  await guide.scrollIntoViewIfNeeded();
  await expect(guide.locator("xpath=..")).toHaveCSS("opacity", "1");
  const rows = guide.locator(".grid > div");
  await expect(rows).toHaveCount(4);
  const rowBounds = await rows.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
  expect(Math.max(...rowBounds) - Math.min(...rowBounds)).toBeLessThan(2);
  const footer = inbox.getByRole("navigation", { name: "Pagination" });
  const guideBounds = (await guide.boundingBox())!;
  const alignedInboxBounds = (await inbox.boundingBox())!;
  const footerBounds = (await footer.boundingBox())!;
  expect(Math.abs(guideBounds.y + guideBounds.height - (alignedInboxBounds.y + alignedInboxBounds.height))).toBeLessThan(2);
  expect(Math.abs(footerBounds.y + footerBounds.height - (alignedInboxBounds.y + alignedInboxBounds.height))).toBeLessThan(2);

  for (const label of ["Unread", "Reminders", "Achievements", "Progress", "System", "All"]) {
    const filter = inbox.getByRole("button", { name: label, exact: true });
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
  }
  await inbox.getByRole("button", { name: "Unread", exact: true }).click();
  await expect(inbox.locator("[data-notification-id]").first()).toBeVisible();
  await unreadAction.click();
  await expect(inbox.getByRole("button", { name: "Unread", exact: true })).toHaveAttribute("aria-pressed", "true");
  await learnerPage.evaluate(() => { const main = document.querySelector<HTMLElement>("main[data-authenticated-motion]"); if (main) main.scrollTop = 0; });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08h/notifications-1440.png", fullPage: true });

  for (const width of [768, 390, 320]) {
    await learnerPage.setViewportSize({ width, height: 1000 });
    const box = (await inbox.boundingBox())!;
    const summaryBounds = (await unread.boundingBox())!;
    const preferenceBounds = (await preferences.boundingBox())!;
    const guideBoundsAtWidth = (await guide.boundingBox())!;
    for (const panel of [summaryBounds, preferenceBounds, guideBoundsAtWidth]) {
      expect(Math.abs(box.x - panel.x)).toBeLessThan(2);
      expect(Math.abs(box.width - panel.width)).toBeLessThan(2);
    }
    expect(summaryBounds.y).toBeLessThan(box.y);
    expect(box.y).toBeLessThan(preferenceBounds.y);
    expect(preferenceBounds.y).toBeLessThan(guideBoundsAtWidth.y);
    const overflow = await learnerPage.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: window.innerWidth, main: document.querySelector<HTMLElement>("main[data-authenticated-motion]")?.scrollWidth ?? 0, mainClient: document.querySelector<HTMLElement>("main[data-authenticated-motion]")?.clientWidth ?? 0 }));
    expect(overflow.document).toBeLessThanOrEqual(width);
    expect(overflow.main).toBeLessThanOrEqual(overflow.mainClient);
    if (width === 390) await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08h/notifications-390.png", fullPage: true });
  }

  await learnerPage.context().clearCookies();
  await learnerPage.context().addCookies([{ name: "abii_session", value: fixture.emptyToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await waitForLearnerRoute(learnerPage, "/notifications");
  await expect(learnerPage.getByText("Nothing new right now. Abii will keep your learning updates here.")).toBeVisible();
  await expect(learnerPage.locator("main")).toBeVisible();
});
