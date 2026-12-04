import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

test("@phase2 dashboard uses independent stats, the study-first order, and responsive layouts", async ({ learnerPage }) => {
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  await learnerPage.setViewportSize({ width: 1440, height: 900 });
  await waitForLearnerRoute(learnerPage, "/dashboard");
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await learnerPage.setViewportSize({ width, height: 900 });
    await expect(learnerPage.locator('[aria-label="Study statistics"]')).toBeVisible();
    const statCards = learnerPage.locator('[aria-label="Study statistics"] [data-learner-stat-card]');
    await expect(statCards).toHaveCount(4);
    if (width >= 1024) {
      const bounds = await statCards.evaluateAll(cards => cards.map(card => card.getBoundingClientRect()));
      expect(Math.max(...bounds.map(card => card.width)) - Math.min(...bounds.map(card => card.width))).toBeLessThanOrEqual(1);
      expect(Math.max(...bounds.map(card => card.height)) - Math.min(...bounds.map(card => card.height))).toBeLessThanOrEqual(1);
      const headerTops = await statCards.locator("[data-stat-header]").evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
      const valueTops = await statCards.locator("[data-stat-value]").evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
      expect(Math.max(...headerTops) - Math.min(...headerTops)).toBeLessThanOrEqual(1);
      expect(Math.max(...valueTops) - Math.min(...valueTops)).toBeLessThanOrEqual(1);
    }
    await expect(learnerPage.getByRole("heading", { name: "Today’s Review" })).toBeVisible();
    await expect(learnerPage.getByRole("heading", { name: "Study Calendar" })).toBeVisible();
    await expect(learnerPage.locator("#subjects-heading")).toBeVisible();
    await expect(learnerPage.locator('section[aria-labelledby="dashboard-featured-title"] h2')).toBeVisible();
    await expect(learnerPage.getByRole("heading", { name: "Quick Actions" })).toHaveCount(0);
    expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 1440) {
      await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/dashboard-v2-1440.png", fullPage: true });
      await learnerPage.locator("#authenticated-main").evaluate((el) => { el.scrollTop = el.scrollHeight; });
      await learnerPage.waitForTimeout(450);
      await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/dashboard-v2-1440-lower.png", fullPage: true });
      await learnerPage.locator("#authenticated-main").evaluate((el) => { el.scrollTop = 0; });
    }
    if (width === 390) await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/dashboard-v2-390.png", fullPage: true });
  }
});

test("@phase2 Dashboard review and calendar resolve together with the approved responsive composition", async ({ learnerPage }) => {
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  let calendarClientRequests = 0;
  learnerPage.on("request", (request) => {
    if (request.url().includes("/api/dashboard/study-calendar")) calendarClientRequests += 1;
  });
  await learnerPage.setViewportSize({ width: 1440, height: 900 });
  await waitForLearnerRoute(learnerPage, "/dashboard");
  await expect(learnerPage.getByRole("heading", { name: "Today’s Review" })).toBeVisible();
  await expect(learnerPage.getByRole("heading", { name: "Study Calendar" })).toBeVisible();
  await expect(learnerPage.getByText("A little progress every day")).toBeVisible();
  await expect(learnerPage.getByRole("link", { name: /Start Due Review/ })).toHaveAttribute("href", "/review/setup?reviewFilter=due");
  await expect(learnerPage.getByRole("link", { name: "Custom Review" })).toHaveAttribute("href", "/review/setup");
  await expect(learnerPage.getByRole("img", { name: /Study calendar heatmap/ })).toBeVisible();
  expect(calendarClientRequests).toBe(0);

  const reviewPanel = learnerPage.locator('[aria-labelledby="today-review-heading"]');
  const calendarPanel = learnerPage.locator('[aria-labelledby="study-calendar-heading"]');
  await Promise.all(
    [reviewPanel, calendarPanel].map((panel) =>
      panel.evaluate((element) => Promise.all(
        element.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined)),
      )),
    ),
  );
  const desktopBounds = await Promise.all([reviewPanel, calendarPanel].map((panel) => panel.boundingBox()));
  expect(desktopBounds[0]).not.toBeNull();
  expect(desktopBounds[1]).not.toBeNull();
  expect(Math.abs(desktopBounds[0]!.y - desktopBounds[1]!.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(desktopBounds[0]!.height - desktopBounds[1]!.height)).toBeLessThanOrEqual(1);
  await learnerPage.locator("#authenticated-main").evaluate((main) => {
    const panel = main.querySelector('[aria-labelledby="today-review-heading"]');
    if (panel) main.scrollTop += panel.getBoundingClientRect().top - 120;
  });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/dashboard-review-v1-desktop.png" });

  await learnerPage.setViewportSize({ width: 390, height: 844 });
  const dueAction = learnerPage.getByRole("link", { name: /Start Due Review/ });
  const customAction = learnerPage.getByRole("link", { name: "Custom Review" });
  const mobileButtons = await Promise.all([dueAction, customAction].map((button) => button.boundingBox()));
  expect(mobileButtons[0]).not.toBeNull();
  expect(mobileButtons[1]).not.toBeNull();
  expect(Math.abs(mobileButtons[0]!.x - mobileButtons[1]!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(mobileButtons[0]!.width - mobileButtons[1]!.width)).toBeLessThanOrEqual(1);
  expect(mobileButtons[1]!.y).toBeGreaterThan(mobileButtons[0]!.y);
  expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await learnerPage.locator("#authenticated-main").evaluate((main) => {
    const panel = main.querySelector('[aria-labelledby="today-review-heading"]');
    if (panel) main.scrollTop += panel.getBoundingClientRect().top - 72;
  });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/dashboard-review-v1-mobile-390.png" });
});

test("@phase2 new learner sees genuine empty dashboard guidance", async ({ learnerPage }) => {
  const fixture = await readFixture();
  await learnerPage.context().addCookies([{ name: "abii_session", value: fixture.emptyToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);
  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, "/dashboard");
  await expect(learnerPage.getByRole("link", { name: "Add Study Materials" })).toHaveAttribute("href", "/subjects");
  await expect(learnerPage.getByRole("heading", { name: "Your study library starts here" })).toBeVisible();
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/dashboard-v2-empty-state.png", fullPage: true });
  await learnerPage.locator("#authenticated-main").evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await learnerPage.waitForTimeout(450);
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/dashboard-v2-empty-state-lower.png", fullPage: true });
});

test("@phase2 review actions preserve due-only and custom review routes", async ({ learnerPage }) => {
  await learnerPage.setViewportSize({ width: 1440, height: 900 });
  await waitForLearnerRoute(learnerPage, "/dashboard");
  const due = learnerPage.getByRole("link", { name: /Start Due Review/ });
  await expect(due).toHaveAttribute("href", "/review/setup?reviewFilter=due");
  await expect(learnerPage.getByRole("link", { name: "Custom Review" })).toHaveAttribute("href", "/review/setup");
});

test("@phase2 learner destructive modal keeps responsive footer geometry and dismissal", async ({ learnerPage }) => {
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, "/settings");
  const trigger = learnerPage.getByRole("button", { name: "Clear", exact: true });
  await trigger.scrollIntoViewIfNeeded();
  await learnerPage.waitForLoadState("networkidle");
  await trigger.click();
  let dialog = learnerPage.getByRole("alertdialog", { name: "Clear Study History?" });
  await expect(dialog).toBeVisible();
  await dialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined))));
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/shared-modal-v2-desktop.png", fullPage: false });
  const confirm = dialog.getByRole("button", { name: "Clear Study History" });
  await expect.poll(() => confirm.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(248, 118, 156)");
  const actions = dialog.locator("footer > button");
  expect(await actions.nth(0).evaluate((el) => Math.round(el.getBoundingClientRect().width))).toBe(await actions.nth(1).evaluate((el) => Math.round(el.getBoundingClientRect().width)));
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/shared-modal-v2-destructive.png", fullPage: false });
  await learnerPage.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await trigger.click();
  dialog = learnerPage.getByRole("alertdialog", { name: "Clear Study History?" });
  await expect(dialog).toBeVisible();
  await dialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined))));
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/shared-modal-v2-390.png", fullPage: false });
  await learnerPage.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, "/subjects");
  await learnerPage.waitForLoadState("networkidle");
  const addSubject = learnerPage.getByRole("button", { name: "Add Subject", exact: true });
  await addSubject.scrollIntoViewIfNeeded();
  await addSubject.click();
  let formDialog = learnerPage.getByRole("dialog", { name: "Create a Subject" });
  await expect(formDialog).toBeVisible();
  await formDialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined))));
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/shared-form-modal-v2-desktop.png", fullPage: false });
  await learnerPage.keyboard.press("Escape");
  await expect(formDialog).toBeHidden();

  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await addSubject.click();
  formDialog = learnerPage.getByRole("dialog", { name: "Create a Subject" });
  await expect(formDialog).toBeVisible();
  await formDialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined))));
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/shared-form-modal-v2-390.png", fullPage: false });
  await learnerPage.keyboard.press("Escape");
  await expect(formDialog).toBeHidden();
});
