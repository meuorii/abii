import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

test("@phase2 Dashboard V3.2 keeps a desktop pair and full-width tablet cards", async ({ learnerPage }, testInfo) => {
  const requests: string[] = [];
  learnerPage.on("request", (request) => {
    if (request.url().includes("/api/dashboard/study-calendar")) requests.push(request.url());
  });
  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, "/dashboard");
  const main = learnerPage.getByRole("main", { name: "Application content" });
  const review = main.getByRole("region", { name: "Today’s Review" });
  const calendar = main.getByRole("region", { name: "Study Calendar" });

  await expect(main.locator("h1")).toHaveText("What should you study today?");
  await expect(main.locator("h2")).toHaveText(["Today’s Review", "Study Calendar"]);
  await expect(review.getByRole("link", { name: "Start Due Review" })).toHaveAttribute("href", "/review/setup?reviewFilter=due");
  await expect(review.getByRole("link", { name: "Custom Review" })).toHaveAttribute("href", "/review/setup");
  await expect(calendar.getByRole("img", { name: /Study calendar heatmap/ })).toBeVisible();
  await expect(calendar.getByText("Sun", { exact: true }).locator("..").locator("span")).toHaveText(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
  await expect(review.getByRole("link", { name: "Custom Review" })).toHaveCSS("color", "rgb(248, 118, 156)");

  for (const width of [1920, 1440, 1280, 1024, 834, 820, 768, 430, 390, 375, 320]) {
    await learnerPage.setViewportSize({ width, height: 1000 });
    await expect.poll(async () => {
      const [left, right] = await Promise.all([review.boundingBox(), calendar.boundingBox()]);
      if (!left || !right) return false;
      return width >= 1280
        ? left.x < right.x && Math.abs(left.y - right.y) <= 1 && Math.abs(left.height - right.height) <= 1 && right.width > left.width
        : left.x === right.x && Math.abs(left.width - right.width) <= 1 && right.y >= left.y + left.height;
    }).toBe(true);
    expect(await main.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(await main.evaluate((element) => element.clientWidth));
    if (width === 1440 || width === 390) {
      await learnerPage.screenshot({ path: testInfo.outputPath(`dashboard-v3.2-${width}.png`) });
    }
  }
  expect(requests).toEqual([]);

  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  const inspect = calendar.getByRole("combobox", { name: "Inspect a study date" });
  const displayDate = await inspect.locator("option").last().textContent();
  await inspect.selectOption({ index: await inspect.locator("option").count() - 1 });
  await expect(learnerPage.getByLabel("Study date details")).toContainText(displayDate ?? "");
  await learnerPage.keyboard.press("Escape");
  await expect(learnerPage.getByLabel("Study date details")).toHaveCount(0);
  await expect(inspect).toBeFocused();
});

test("@phase2 new learners see empty library and calendar guidance", async ({ learnerPage }) => {
  const fixture = await readFixture();
  await learnerPage.context().addCookies([{ name: "abii_session", value: fixture.emptyToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);
  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, "/dashboard");
  await expect(learnerPage.getByRole("link", { name: "Add Study Materials" })).toHaveAttribute("href", "/subjects");
  await expect(learnerPage.getByText("Add flashcards to start your first review.")).toBeVisible();
  await expect(learnerPage.getByText("Complete a study session to see it here.")).toBeVisible();
  await expect(learnerPage.getByRole("link", { name: "Start Due Review" })).toHaveCount(0);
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
