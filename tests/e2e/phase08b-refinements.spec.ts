import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

async function captureMain(page: import("@playwright/test").Page, path: string, selector: string) {
  const main = page.getByRole("main", { name: "Application content" });
  await page.locator(selector).scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await page.evaluate(() => Promise.all(document.getAnimations().filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => undefined))));
  await page.screenshot({ path });
  await main.evaluate(element => (element as HTMLElement).scrollTo({ top: 0, behavior: "instant" }));
}

test("@phase08b Topic and Subject Flashcard Studio use the stacked editorial answer layout", async ({ learnerPage }) => {
  test.setTimeout(180_000);
  const fixture = await readFixture();
  await mkdir("docs/ABII_V2/evidence", { recursive: true });

  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, `/subjects/${fixture.subjectId}/topics/${fixture.topicId}`);
  const list = learnerPage.getByTestId("flashcard-studio-list");
  await learnerPage.getByRole("group", { name: "Filter flashcards by type" }).getByRole("button", { name: "Standard · 6" }).click();
  const standard = list.locator("li").filter({ hasText: "What is the basic unit of life?" });
  await expect(standard).toBeVisible();
  await expect(list.getByText("Not reviewed yet", { exact: true })).toHaveCount(0);
  await expect(list.getByText("Reviewed", { exact: true })).toHaveCount(0);
  await expect(list.getByText("Long Synthetic Topic Name for Hero Wrapping Checks", { exact: true })).toHaveCount(0);
  await expect(standard.locator("[data-answer-panel]")).toHaveClass(/bg-secondary-surface/);
  await expect(standard.locator("[data-answer-label]")).toHaveClass(/text-muted/);
  await expect(standard.locator("[data-answer-text]")).toHaveClass(/text-primary/);
  await expect(standard.locator("[data-card-type]")).not.toHaveClass(/bg-|border-/);
  await expect(standard.getByRole("button", { name: /View What is the basic unit of life/ })).toBeVisible();
  await expect(standard.getByRole("button", { name: /Edit What is the basic unit of life/ })).toBeVisible();
  await expect(standard.getByRole("button", { name: /Delete What is the basic unit of life/ })).toBeVisible();
  await learnerPage.getByRole("group", { name: "Filter flashcards by type" }).getByRole("button", { name: "Enumeration · 2" }).click();
  const enumeration = list.locator("li").filter({ hasText: "Name two cell structures." });
  await expect(enumeration).toBeVisible();
  await expect(list.getByText("Long Synthetic Topic Name for Hero Wrapping Checks", { exact: true })).toHaveCount(0);
  await expect(enumeration.locator("[data-enumeration-answer]").getByText("Nucleus")).toHaveClass(/text-primary/);
  await expect(enumeration.locator("[data-enumeration-answer]").getByText("1.")).toHaveClass(/text-foreground/);
  await expect(enumeration.getByText("Type & Status", { exact: true })).toHaveCount(0);
  const longEnumeration = list.locator("li").filter({ hasText: "Name five cell structures." });
  await expect(longEnumeration.locator("[data-enumeration-overflow]")).toHaveText("+2 more");
  await longEnumeration.getByRole("button", { name: /View Name five cell structures/ }).click();
  const details = learnerPage.getByRole("dialog", { name: "Flashcard Details" });
  await expect(details.getByText("Mitochondrion", { exact: true })).toBeVisible();
  await expect(details.getByText("Ribosome", { exact: true })).toBeVisible();
  await expect(details.getByText("Golgi apparatus", { exact: true })).toBeVisible();
  await details.getByRole("button", { name: "Close" }).click();
  await captureMain(learnerPage, "docs/ABII_V2/evidence/phase08b-topic-flashcard-studio-1440.png", "[data-testid='flashcard-studio-list']");

  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await expect(learnerPage.locator("[data-answer-panel]").first()).toBeVisible();
  expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await captureMain(learnerPage, "docs/ABII_V2/evidence/phase08b-topic-flashcard-studio-390.png", "[data-testid='flashcard-studio-list']");
  await learnerPage.setViewportSize({ width: 320, height: 844 });
  expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await longEnumeration.scrollIntoViewIfNeeded();
  await learnerPage.waitForTimeout(900);
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08b-enumeration-wrapping-320.png" });

  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, `/subjects/${fixture.subjectId}`);
  await learnerPage.getByRole("tab", { name: "All Flashcards" }).click();
  const subjectList = learnerPage.getByTestId("flashcard-studio-list");
  await expect(subjectList.getByText("Long Synthetic Topic Name for Hero Wrapping Checks", { exact: true }).first()).toBeVisible();
  await captureMain(learnerPage, "docs/ABII_V2/evidence/phase08b-subject-flashcards-1440.png", "[data-testid='flashcard-studio-list']");
  for (const [width, height] of [[390, 844], [768, 900], [1024, 900]] as const) {
    await learnerPage.setViewportSize({ width, height });
    expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 390) await captureMain(learnerPage, "docs/ABII_V2/evidence/phase08b-subject-flashcards-390.png", "[data-testid='flashcard-studio-list']");
  }
});

test("@phase08b Progress content keeps the authenticated main as the only vertical scroll owner", async ({ learnerPage }) => {
  const fixture = await readFixture();
  await learnerPage.setViewportSize({ width: 1440, height: 960 });
  await waitForLearnerRoute(learnerPage, "/dashboard");
  await learnerPage.getByRole("link", { name: "Progress", exact: true }).click();
  await expect(learnerPage.getByRole("heading", { name: "Study Activity" })).toBeVisible({ timeout: 30_000 });
  await expect(learnerPage.locator("main canvas").first()).toBeVisible();
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08b-progress-completed-sessions-1440.png" });
  const main = learnerPage.getByRole("main", { name: "Application content" });
  const baseline = await learnerPage.evaluate(() => ({
    documentTop: document.scrollingElement?.scrollTop ?? -1,
    documentHeight: document.scrollingElement?.scrollHeight ?? -1,
    documentClient: document.scrollingElement?.clientHeight ?? -1,
    mainHeight: document.getElementById("authenticated-main")?.scrollHeight ?? -1,
    mainClient: document.getElementById("authenticated-main")?.clientHeight ?? -1,
  }));
  expect(baseline.documentHeight).toBeLessThanOrEqual(baseline.documentClient + 1);
  expect(baseline.mainHeight).toBeGreaterThan(baseline.mainClient);
  await learnerPage.mouse.move(700, 400);
  await main.evaluate(element => (element as HTMLElement).scrollTo({ top: 450, behavior: "instant" }));
  await learnerPage.waitForTimeout(100);
  await learnerPage.mouse.wheel(0, 650);
  await learnerPage.waitForTimeout(150);
  const interior = await learnerPage.evaluate(() => ({ documentTop: document.scrollingElement?.scrollTop ?? -1, mainTop: document.getElementById("authenticated-main")?.scrollTop ?? -1 }));
  expect(interior.documentTop).toBe(0);
  expect(interior.mainTop).toBeGreaterThan(450);

  const atBottom = await main.evaluate(element => {
    const scroller = element as HTMLElement;
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: "instant" });
    return { top: scroller.scrollTop, max: scroller.scrollHeight - scroller.clientHeight };
  });
  await learnerPage.mouse.wheel(0, 1200);
  await learnerPage.waitForTimeout(150);
  const boundary = await learnerPage.evaluate(() => ({ documentTop: document.scrollingElement?.scrollTop ?? -1, mainTop: document.getElementById("authenticated-main")?.scrollTop ?? -1 }));
  expect(boundary.documentTop).toBe(0);
  expect(boundary.mainTop).toBeGreaterThanOrEqual(atBottom.max - 2);
  expect(boundary.mainTop).toBeGreaterThanOrEqual(atBottom.top - 2);

  await main.evaluate(element => (element as HTMLElement).scrollTo({ top: 250, behavior: "instant" }));
  const before = await main.evaluate(element => (element as HTMLElement).scrollTop);
  const chartRect = await learnerPage.getByRole("heading", { name: "Study Activity" }).boundingBox();
  await learnerPage.getByRole("group", { name: "Study activity period" }).getByRole("button", { name: "30 days" }).click();
  await expect(learnerPage.getByText("Completed sessions · 30 days")).toBeVisible();
  const afterFilter = await main.evaluate(element => (element as HTMLElement).scrollTop);
  expect(Math.abs(afterFilter - before)).toBeLessThanOrEqual(2);
  await learnerPage.getByRole("group", { name: "Study activity period" }).getByRole("button", { name: "7 days" }).click();
  await expect(learnerPage.getByText("Completed sessions · 7 days")).toBeVisible();
  await learnerPage.getByRole("group", { name: "Study activity period" }).getByRole("button", { name: "90 days" }).click();
  await expect(learnerPage.getByText("Completed sessions · 90 days")).toBeVisible();
  expect(chartRect).not.toBeNull();
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await main.evaluate(element => (element as HTMLElement).scrollTo({ top: 0, behavior: "instant" }));
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08b-progress-completed-sessions-390.png" });
  await learnerPage.goto(`${fixture.baseURL}/dashboard`, { waitUntil: "domcontentloaded", timeout: 30_000 });
  await expect(learnerPage.getByRole("heading", { name: "What should you study today?" })).toBeVisible();
  await learnerPage.goBack();
  await expect(learnerPage.getByRole("heading", { name: "Study Activity" })).toBeVisible();
  const afterHistory = await learnerPage.evaluate(() => ({ documentTop: document.scrollingElement?.scrollTop ?? -1, mainTop: document.getElementById("authenticated-main")?.scrollTop ?? -1 }));
  expect(afterHistory.documentTop).toBe(0);
  expect(afterHistory.mainTop).toBe(0);
  expect(fixture.baseURL).toContain("127.0.0.1");
});
