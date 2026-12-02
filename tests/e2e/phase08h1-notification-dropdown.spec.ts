import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

type ObservedAnimation = { target: string | null; duration: number; delay: number; hasTransform: boolean };
type AnimationWindow = Window & { __dropdownAnimations?: ObservedAnimation[] };

test("@phase08h2 notification dropdown reveals nine rows through its own scroll viewport", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  const fixture = await readFixture();
  await learnerPage.context().clearCookies();
  await learnerPage.context().addCookies([{ name: "abii_session", value: fixture.notificationToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);
  await learnerPage.addInitScript(() => {
    const targetWindow = window as AnimationWindow;
    targetWindow.__dropdownAnimations = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const element = this as HTMLElement;
      if (element.matches("[data-notification-dropdown-row], #notification-popover")) {
        const timing = typeof options === "number" ? { duration: options } : options ?? {};
        const frames = (Array.isArray(keyframes) ? keyframes : [keyframes]) as Array<Keyframe | PropertyIndexedKeyframes>;
        targetWindow.__dropdownAnimations?.push({
          target: element.dataset.notificationId ?? element.id ?? null,
          duration: Number(timing.duration ?? 0),
          delay: Number(timing.delay ?? 0),
          hasTransform: frames.some((frame) => ["transform", "translate", "rotate", "scale"].some((key) => key in frame)),
        });
      }
      return animate.call(this, keyframes, options);
    };
  });
  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, "/dashboard");
  const notificationsRequest = "**/api/notifications?limit=9";
  await learnerPage.route(notificationsRequest, async (route) => {
    const response = await route.fetch();
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({ response });
  });

  const trigger = learnerPage.getByRole("button", { name: /^Notifications/ });
  await trigger.click();
  const panel = learnerPage.getByRole("region", { name: "Recent notifications" });
  await expect(panel).toBeVisible();
  await expect.poll(() => learnerPage.evaluate(() => (window as AnimationWindow).__dropdownAnimations?.some((animation) => animation.target === "notification-popover" && animation.duration === 240) ?? false)).toBe(true);
  const viewport = panel.locator("[data-notification-dropdown-scroll]");
  const rows = panel.locator("[data-notification-dropdown-row]");
  const loading = panel.getByRole("status", { name: "Loading recent notifications" });
  await expect(loading.locator(":scope > [aria-hidden='true']")).toHaveCount(3);
  await expect(rows).toHaveCount(9);
  await learnerPage.unroute(notificationsRequest);
  await expect(panel.getByRole("heading", { name: "Notifications" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Mark all notifications in your inbox as read" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Close recent notifications" })).toBeVisible();
  await expect(panel.getByText(/unread update|Showing \d+|Scroll to see older|complete history/i)).toHaveCount(0);
  await expect(panel.getByRole("link", { name: "View all notifications" })).toBeVisible();
  const preferencesLink = panel.getByRole("link", { name: "Manage notification preferences" });
  await expect(preferencesLink).toHaveAttribute("href", "/settings#notification-preferences");
  await expect(preferencesLink).toHaveCSS("width", "44px");

  const initialGeometry = await viewport.evaluate((element) => {
    const body = element as HTMLElement;
    const notificationRows = Array.from(body.querySelectorAll<HTMLElement>("[data-notification-dropdown-row]"));
    const firstThreeHeight = notificationRows.slice(0, 3).reduce((total, row) => total + row.offsetHeight, 0);
    const viewportRect = body.getBoundingClientRect();
    const fourthStyle = getComputedStyle(notificationRows[3]);
    const translateY = fourthStyle.transform === "none" ? 0 : new DOMMatrixReadOnly(fourthStyle.transform).m42;
    return {
      clientHeight: body.clientHeight,
      firstThreeHeight,
      fourthNaturalTop: notificationRows[3].getBoundingClientRect().top - translateY,
      viewportBottom: viewportRect.top + body.clientTop + body.clientHeight,
    };
  });
  expect(Math.abs(initialGeometry.clientHeight - initialGeometry.firstThreeHeight)).toBeLessThanOrEqual(1);
  expect(initialGeometry.fourthNaturalTop).toBeGreaterThanOrEqual(initialGeometry.viewportBottom - 1);

  const delays = await rows.evaluateAll((elements) => elements.slice(0, 3).map((element) => Number(element.getAttribute("data-reveal-delay"))));
  expect(delays).toEqual([180, 300, 420]);
  const initialAnimations = await learnerPage.evaluate(() => (window as AnimationWindow).__dropdownAnimations ?? []);
  for (const index of [0, 1, 2]) {
    const id = await rows.nth(index).getAttribute("data-notification-id");
    const delay = delays[index];
    expect(initialAnimations.some((animation) => animation.target === id && animation.duration === 380 && animation.delay === delay)).toBe(true);
  }
  await expect(rows.nth(0)).toHaveCSS("opacity", "1", { timeout: 1500 });
  await expect(rows.nth(2)).toHaveCSS("opacity", "1", { timeout: 1500 });
  await expect(rows.nth(3)).toHaveCSS("opacity", "0");
  await mkdir("docs/ABII_V2/evidence/phase08h2", { recursive: true });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08h2/dropdown-1440.png", fullPage: true });

  const header = panel.locator("header");
  const footer = panel.locator("footer");
  const headerBefore = await header.boundingBox();
  const footerBefore = await footer.boundingBox();
  for (const row of await rows.all()) {
    await row.scrollIntoViewIfNeeded();
    await expect(row).toHaveCSS("opacity", "1", { timeout: 2000 });
  }
  expect(await viewport.evaluate((element) => (element as HTMLElement).scrollTop)).toBeGreaterThan(0);
  const headerAfter = await header.boundingBox();
  const footerAfter = await footer.boundingBox();
  expect(headerAfter!.y).toBe(headerBefore!.y);
  expect(footerAfter!.y).toBe(footerBefore!.y);

  const firstRow = rows.nth(0);
  const firstOpacity = await firstRow.evaluate((element) => getComputedStyle(element).opacity);
  const runningBeforeRead = await firstRow.evaluate((element) => element.getAnimations().filter((animation) => animation.playState === "running").length);
  const animationCallsBeforeRead = await learnerPage.evaluate(() => (window as AnimationWindow).__dropdownAnimations?.length ?? 0);
  await firstRow.getByRole("button", { name: /Mark .* as read/ }).click();
  await expect(firstRow).toHaveCSS("opacity", firstOpacity);
  expect(await firstRow.evaluate((element) => element.getAnimations().filter((animation) => animation.playState === "running").length)).toBe(runningBeforeRead);
  expect(await learnerPage.evaluate(() => (window as AnimationWindow).__dropdownAnimations?.length ?? 0)).toBe(animationCallsBeforeRead);
  const animationCountBeforeReopen = await learnerPage.evaluate(() => (window as AnimationWindow).__dropdownAnimations?.length ?? 0);
  const firstNotificationId = await firstRow.getAttribute("data-notification-id");

  for (const width of [768, 390, 320]) {
    await learnerPage.setViewportSize({ width, height: width < 640 ? 720 : 900 });
    await viewport.evaluate((element) => { (element as HTMLElement).scrollTop = 0; });
    const panelBounds = await panel.boundingBox();
    const footerBounds = await panel.locator("footer").boundingBox();
    const mobileGeometry = await learnerPage.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: innerWidth }));
    expect(panelBounds!.x).toBeGreaterThanOrEqual(0);
    expect(panelBounds!.x + panelBounds!.width).toBeLessThanOrEqual(width);
    expect(footerBounds!.y).toBeGreaterThanOrEqual(panelBounds!.y);
    expect(footerBounds!.y + footerBounds!.height).toBeLessThanOrEqual(panelBounds!.y + panelBounds!.height + 1);
    expect(mobileGeometry.width).toBeLessThanOrEqual(mobileGeometry.viewport);
    if (width === 390 || width === 320) await learnerPage.screenshot({ path: `docs/ABII_V2/evidence/phase08h2/dropdown-${width}.png`, fullPage: true });
  }

  await learnerPage.keyboard.press("Escape");
  await expect.poll(() => learnerPage.evaluate(() => document.getElementById("notification-popover")?.getAnimations().some((animation) => animation.effect?.getComputedTiming().duration === 180) ?? false)).toBe(true);
  await expect(panel).toHaveCount(0);
  await trigger.click();
  await expect(panel).toBeVisible();
  await trigger.click();
  await trigger.click();
  await expect(panel).toBeVisible();
  await expect(panel).toHaveCount(1);
  const reopenedRows = panel.locator("[data-notification-dropdown-row]");
  await expect(reopenedRows).toHaveCount(9);
  const reopenedAnimations = await learnerPage.evaluate(() => (window as AnimationWindow).__dropdownAnimations ?? []);
  expect(reopenedAnimations.slice(animationCountBeforeReopen).some((animation) => animation.target === firstNotificationId && animation.duration === 380 && animation.delay === 180)).toBe(true);

  await learnerPage.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await learnerPage.emulateMedia({ reducedMotion: "reduce" });
  await learnerPage.reload();
  await waitForLearnerRoute(learnerPage, "/dashboard");
  const reducedTrigger = learnerPage.getByRole("button", { name: /^Notifications/ });
  await reducedTrigger.click();
  const reducedPanel = learnerPage.getByRole("region", { name: "Recent notifications" });
  await expect(reducedPanel).toBeVisible();
  const reducedAnimations = await learnerPage.evaluate(() => (window as AnimationWindow).__dropdownAnimations ?? []);
  expect(reducedAnimations.some((animation) => animation.target === "notification-popover" && animation.duration === 120 && !animation.hasTransform)).toBe(true);
  await expect(reducedPanel.locator("[data-notification-dropdown-row]").first()).toHaveCSS("opacity", "1");
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08h2/dropdown-reduced.png", fullPage: true });

  await learnerPage.keyboard.press("Escape");
  await expect(reducedPanel).toHaveCount(0);
  await learnerPage.emulateMedia({ reducedMotion: "no-preference" });
  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, "/notifications");
  const preferences = learnerPage.locator("#notification-preferences");
  await preferences.scrollIntoViewIfNeeded();
  await expect(preferences.locator("xpath=..")).toHaveCSS("opacity", "1");
  await expect(preferences.locator("xpath=..")).not.toHaveClass(/flex-1/);
  const securityPanel = preferences.locator("p").filter({ hasText: "Account and security updates are always enabled." });
  const managePreferences = preferences.getByRole("link", { name: "Manage Preferences" });
  const securityBounds = await securityPanel.boundingBox();
  const manageBounds = await managePreferences.boundingBox();
  const preferencesBounds = await preferences.boundingBox();
  expect(Math.abs(manageBounds!.y - (securityBounds!.y + securityBounds!.height) - 16)).toBeLessThan(1);
  expect(Math.abs(preferencesBounds!.y + preferencesBounds!.height - manageBounds!.y - manageBounds!.height - 21)).toBeLessThan(1);

  await learnerPage.context().clearCookies();
  await learnerPage.context().addCookies([{ name: "abii_session", value: fixture.emptyToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);
  await waitForLearnerRoute(learnerPage, "/dashboard");
  await learnerPage.getByRole("button", { name: /^Notifications/ }).click();
  const sparsePanel = learnerPage.getByRole("region", { name: "Recent notifications" });
  await expect(sparsePanel.getByText("All caught up!")).toBeVisible();
  const sparseBounds = await sparsePanel.boundingBox();
  expect(sparseBounds!.height).toBeLessThan(500);
});
