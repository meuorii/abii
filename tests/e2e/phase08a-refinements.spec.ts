import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

async function screenshotSection(page: import("@playwright/test").Page, selector: string, path: string, alignTop = false) {
  const main = page.getByRole("main", { name: "Application content" });
  await main.evaluate(async element => {
    const scroller = element as HTMLElement;
    for (let top = 0; top < scroller.scrollHeight; top += 450) {
      scroller.scrollTo({ top, behavior: "instant" });
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    }
  });
  await page.waitForTimeout(850);
  await page.locator(selector).scrollIntoViewIfNeeded();
  if (alignTop) await page.locator(selector).evaluate(element => {
    const scroller = document.getElementById("authenticated-main");
    if (!scroller) return;
    const rect = element.getBoundingClientRect();
    const rootRect = scroller.getBoundingClientRect();
    scroller.scrollTo({ top: scroller.scrollTop + rect.top - rootRect.top - 140, behavior: "instant" });
  });
  await page.waitForTimeout(850);
  await page.evaluate(() => Promise.all(document.getAnimations().filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => undefined))));
  await page.screenshot({ path });
}

test("@phase08a learner refinements preserve responsive local pagination and editorial layouts", async ({ learnerPage }) => {
  test.setTimeout(180_000);
  const fixture = await readFixture();
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, "/dashboard");
  await expect(learnerPage.getByText("Learn a little, Remember a lot", { exact: true })).toBeVisible();
  await screenshotSection(learnerPage, "section[aria-labelledby='subjects-heading']", "docs/ABII_V2/evidence/phase08a-dashboard-subject-list-1440.png", true);

  await waitForLearnerRoute(learnerPage, "/subjects");
  await expect(learnerPage.getByRole("navigation", { name: "Collections pagination" })).toBeVisible();
  await expect(learnerPage.locator("section[aria-labelledby='subject-folders-heading'] article")).toHaveCount(3);
  await expect(learnerPage.getByRole("navigation", { name: "Unfiled subjects pagination" })).toBeVisible();
  await screenshotSection(learnerPage, "section[aria-labelledby='subject-folders-heading']", "docs/ABII_V2/evidence/phase08a-subject-collections-1440.png", true);

  await waitForLearnerRoute(learnerPage, "/subjects/folders/" + fixture.subjectFolderId);
  await expect(learnerPage.getByRole("navigation", { name: "Subject folder pagination" })).toBeVisible();
  await screenshotSection(learnerPage, "nav[aria-label='Subject folder pagination']", "docs/ABII_V2/evidence/phase08a-subject-folder-pagination-1440.png");

  await waitForLearnerRoute(learnerPage, "/subjects/" + fixture.subjectId + "/folders/" + fixture.folderId);
  await expect(learnerPage.getByRole("navigation", { name: "Topic folder pagination" })).toBeVisible();
  await screenshotSection(learnerPage, "nav[aria-label='Topic folder pagination']", "docs/ABII_V2/evidence/phase08a-topic-folder-pagination-1440.png");

  await waitForLearnerRoute(learnerPage, "/subjects/" + fixture.subjectId + "/topics/" + fixture.topicId);
  await expect(learnerPage.getByRole("navigation", { name: "Topic flashcard pagination" })).toBeVisible();
  await expect(learnerPage.getByTestId("flashcard-studio-list").locator("ul > li")).toHaveCount(6);
  await expect(learnerPage.getByText("Question", { exact: true }).first()).toBeVisible();
  await screenshotSection(learnerPage, "[data-testid='flashcard-studio-list']", "docs/ABII_V2/evidence/phase08a-flashcard-studio-1440.png", true);
  await learnerPage.getByRole("button", { name: "Next page" }).click();
  await expect(learnerPage.getByTestId("flashcard-studio-list").locator("ul > li")).toHaveCount(1);
  await learnerPage.getByRole("button", { name: "Previous page" }).click();
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await screenshotSection(learnerPage, "[data-testid='flashcard-studio-list']", "docs/ABII_V2/evidence/phase08a-flashcard-studio-390.png", true);
  expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  for (const width of [320, 768]) {
    await learnerPage.setViewportSize({ width, height: 900 });
    expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }

  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, "/subjects/" + fixture.subjectId);
  await learnerPage.getByRole("tab", { name: "All Flashcards" }).click();
  await expect(learnerPage.getByRole("navigation", { name: "Subject flashcard pagination" })).toBeVisible();
  await expect(learnerPage.getByTestId("flashcard-studio-list").locator("ul > li")).toHaveCount(6);
  await screenshotSection(learnerPage, "[data-testid='flashcard-studio-list']", "docs/ABII_V2/evidence/phase08a-subject-flashcards-1440.png", true);

  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(learnerPage, "/review");
  const dueFilters = learnerPage.getByRole("group", { name: "Filter due cards by category" });
  await expect(dueFilters).toBeVisible();
  await expect(dueFilters.getByRole("button")).toHaveCount(4);
  await expect(learnerPage.getByRole("link", { name: "Continue Learning" })).toBeVisible();
  await learnerPage.getByText("Why are these cards due?", { exact: true }).click();
  await expect(learnerPage.getByText(/Correct answers are scheduled again in 24 hours/)).toBeVisible();
  await expect(learnerPage.getByText("Why are these cards due?")).toBeVisible();
  await screenshotSection(learnerPage, "section[aria-labelledby='due-review-queue-title']", "docs/ABII_V2/evidence/phase08a-due-review-queue-1440.png", true);
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await screenshotSection(learnerPage, "section[aria-labelledby='due-review-queue-title']", "docs/ABII_V2/evidence/phase08a-due-review-queue-390.png", true);
  expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
