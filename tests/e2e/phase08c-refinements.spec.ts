import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

async function selectSubjectTab(page: import("@playwright/test").Page, name: string) {
  const tab = page.getByRole("tab", { name });
  if (await tab.getAttribute("aria-selected") !== "true") await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
}

test("@phase08c3 Subject Detail balances summary groups and preserves the ten-card workspace", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  const fixture = await readFixture();
  expect(fixture.editorialSubjectId).toBeTruthy();
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  await learnerPage.setViewportSize({ width: 1440, height: 1500 });
  await waitForLearnerRoute(learnerPage, `/subjects/${fixture.editorialSubjectId}`);
  await selectSubjectTab(learnerPage, "All Flashcards");

  const cards = learnerPage.getByTestId("flashcard-studio-list").locator("[data-studio-card]");
  await expect(cards).toHaveCount(10);
  await expect(learnerPage.getByRole("heading", { name: "Subject Overview" })).toBeVisible();
  await expect(learnerPage.getByRole("heading", { name: "Review Reminder" })).toBeVisible();
  const subjectSearch = learnerPage.getByRole("searchbox", { name: "Search flashcards" });
  await expect(subjectSearch).toBeVisible();
  await learnerPage.emulateMedia({ reducedMotion: "reduce" });
  expect(Number(await subjectSearch.evaluate(input => getComputedStyle(input.parentElement!).opacity))).toBe(1);
  await learnerPage.emulateMedia({ reducedMotion: "no-preference" });
  const desktop = await learnerPage.evaluate(() => {
    const bounds = (selector: string) => {
      const { x, y, width, height, bottom } = document.querySelector(selector)!.getBoundingClientRect();
      return { x, y, width, height, bottom };
    };
    const rows = [...document.querySelectorAll("[data-studio-card]")].map(element => {
      const rect = element.getBoundingClientRect();
      const question = element.querySelector("[data-card-question]")!;
      const answer = element.querySelector("[data-answer-panel]")!;
      return { x: rect.x, y: rect.y, width: rect.width, padding: getComputedStyle(element).padding, questionFont: getComputedStyle(question).fontSize, questionLineHeight: getComputedStyle(question).lineHeight, answerPadding: getComputedStyle(answer).padding, answerTop: answer.getBoundingClientRect().top, questionBottom: question.getBoundingClientRect().bottom };
    });
    const workspace = document.querySelector("[data-testid=subject-flashcards-workspace]")!;
    const toolbar = workspace.querySelector('[aria-label="Flashcard search and filters"]')!;
    const toolbarWidths = [...toolbar.children].map(element => element.getBoundingClientRect().width).filter(width => width > 1);
    const overview = document.querySelector("[data-testid=subject-overview-panel]")!;
    const summaryGrid = overview.querySelector("[data-testid=subject-summary-grid]")!;
    const overviewHeader = overview.querySelector("#subject-overview-heading")!;
    const reminderHeader = document.querySelector('[data-testid="subject-review-reminder"] h3')!;
    const statNodes = [...overview.querySelectorAll("[data-testid=subject-flashcard-stat], [data-testid=subject-due-stat]")];
    const overviewTiles = statNodes.map(element => { const rect = element.getBoundingClientRect(); return { width: rect.width, height: rect.height, y: rect.y, padding: getComputedStyle(element).padding }; });
    const masteryGroup = overview.querySelector("[data-testid=subject-mastery-group]")!;
    const modeSection = overview.querySelector("[data-testid=subject-mode-mastery]")!;
    const masteryValue = overview.querySelector("[data-testid=subject-overall-mastery]")!;
    const progress = overview.querySelector('[role="progressbar"]')!;
    const mastered = [...overview.querySelectorAll("p")].find(element => element.textContent?.includes("cards fully mastered"))!;
    const modeHeading = overview.querySelector("#subject-mode-mastery-heading")!;
    const modeIndicators = overview.querySelector('[aria-label="Question type completion"]')!;
    const firstMode = modeIndicators.firstElementChild!;
    const detailSpacing = { valueToBar: progress.getBoundingClientRect().top - masteryValue.getBoundingClientRect().bottom, barToMastered: mastered.getBoundingClientRect().top - progress.getBoundingClientRect().bottom, modeToIndicator: firstMode.getBoundingClientRect().top - modeHeading.getBoundingClientRect().bottom };
    const gridStyle = getComputedStyle(summaryGrid);
    const overviewStyle = getComputedStyle(overview);
    const reminderStyle = getComputedStyle(document.querySelector('[data-testid="subject-review-reminder"]')!);
    const overviewHeaderTop = overviewHeader.getBoundingClientRect().top;
    const reminderHeaderTop = reminderHeader.getBoundingClientRect().top;
    const firstRowBottom = Math.max(...statNodes.map(element => element.getBoundingClientRect().bottom), masteryGroup.getBoundingClientRect().bottom);
    const modeBounds = modeSection.getBoundingClientRect();
    const gridBounds = summaryGrid.getBoundingClientRect();
    const reminder = document.querySelector('[data-testid="subject-review-reminder"]')!;
    const reminderAction = reminder.querySelector("a, button")!;
    const masteryLabel = masteryGroup.querySelector("p")!;
    const statHeader = statNodes[0].querySelector("div")!;
    const statIcon = statHeader.querySelector("svg")!;
    const statLabel = statHeader.querySelector("span")!;
    const statValue = statNodes[0].querySelector("[class*=font-bold]")!;
    const firstCard = document.querySelectorAll("[data-studio-card]")[0].getBoundingClientRect();
    const secondCard = document.querySelectorAll("[data-studio-card]")[1].getBoundingClientRect();
    return { overview: bounds("[data-testid=subject-overview-panel]"), reminder: bounds("[data-testid=subject-review-reminder]"), cards: rows, workspaceWidth: workspace.getBoundingClientRect().width, summaryToolbarGap: toolbar.getBoundingClientRect().top - overview.getBoundingClientRect().bottom, toolbarCardGap: firstCard.top - toolbar.getBoundingClientRect().bottom, toolbarWidths, overviewTiles, detailSpacing, cardGap: secondCard.top - firstCard.bottom, summaryGridColumns: gridStyle.gridTemplateColumns.split(" ").length, summaryGridGap: gridStyle.columnGap, summaryRowGap: gridStyle.rowGap, overviewPadding: overviewStyle.padding, reminderPadding: reminderStyle.padding, contentGap: gridBounds.top - overviewHeader.getBoundingClientRect().bottom, headerAlignment: Math.abs(overviewHeaderTop - reminderHeaderTop), masterySpanWidth: masteryGroup.getBoundingClientRect().width, modeSpanWidth: modeBounds.width, gridWidth: gridBounds.width, modeBelowFirstRow: modeBounds.top - firstRowBottom, statHeaderGap: statLabel.getBoundingClientRect().left - statIcon.getBoundingClientRect().right, statLabelToValue: statValue.getBoundingClientRect().top - statHeader.getBoundingClientRect().bottom, statFontSize: getComputedStyle(statValue).fontSize, statLabelSize: getComputedStyle(statLabel).fontSize, masteryLabelSize: getComputedStyle(masteryLabel).fontSize, modeHeadingSize: getComputedStyle(modeHeading).fontSize, modeToIndicator: detailSpacing.modeToIndicator, reviewActionHeight: reminderAction.getBoundingClientRect().height, reviewActionInside: reminderAction.getBoundingClientRect().bottom <= reminder.getBoundingClientRect().bottom - 18 };
  });
  expect(desktop.overview.width / (desktop.overview.width + desktop.reminder.width)).toBeGreaterThan(0.65);
  expect(desktop.reminder.y).toBe(desktop.overview.y);
  expect(desktop.summaryToolbarGap).toBe(16);
  expect(desktop.toolbarCardGap).toBe(16);
  expect(desktop.cardGap).toBe(16);
  const subjectTracks = desktop.toolbarWidths.map(width => width / desktop.toolbarWidths.reduce((sum, value) => sum + value, 0));
  expect(subjectTracks.map(value => Math.round(value * 12))).toEqual([5, 3, 2, 2]);
  expect(Math.abs(desktop.overviewTiles[0].width - desktop.overviewTiles[1].width)).toBeLessThanOrEqual(1);
  expect(Math.abs(desktop.overviewTiles[0].height - desktop.overviewTiles[1].height)).toBeLessThanOrEqual(1);
  expect(Math.abs(desktop.overviewTiles[0].y - desktop.overviewTiles[1].y)).toBeLessThanOrEqual(1);
  expect(desktop.summaryGridColumns).toBe(8);
  expect(desktop.summaryGridGap).toBe("12px");
  expect(desktop.summaryRowGap).toBe("12px");
  expect(desktop.overviewPadding).toBe("20px");
  expect(desktop.reminderPadding).toBe("20px");
  expect(desktop.contentGap).toBe(16);
  expect(desktop.headerAlignment).toBeLessThanOrEqual(1);
  expect(desktop.modeSpanWidth).toBeCloseTo(desktop.gridWidth, 0);
  expect(desktop.modeBelowFirstRow).toBeGreaterThanOrEqual(11);
  expect(desktop.statHeaderGap).toBe(8);
  expect(desktop.statLabelToValue).toBe(8);
  expect(desktop.statFontSize).toBe("30px");
  expect(desktop.statLabelSize).toBe("12px");
  expect(desktop.masteryLabelSize).toBe("12px");
  expect(desktop.modeHeadingSize).toBe("13px");
  expect(desktop.detailSpacing.valueToBar).toBe(8);
  expect(desktop.detailSpacing.barToMastered).toBe(8);
  expect(desktop.modeToIndicator).toBe(12);
  expect(desktop.reviewActionHeight).toBeGreaterThanOrEqual(44);
  expect(desktop.reviewActionInside).toBe(true);
  await expect(learnerPage.getByTestId("subject-review-reminder").getByRole("link", { name: /Start Review/ })).toHaveAttribute("href", `/review/setup?subjectId=${fixture.editorialSubjectId}`);
  await learnerPage.getByTestId("subject-overview-panel").getByRole("button", { name: "Edit" }).click();
  await expect(learnerPage.getByRole("tab", { name: "Settings" })).toHaveAttribute("aria-selected", "true");
  await selectSubjectTab(learnerPage, "All Flashcards");
  expect(desktop.cards.every(card => Math.abs(card.x - desktop.cards[0].x) <= 1)).toBe(true);
  expect(desktop.cards.every(card => Math.abs(card.width - desktop.cards[0].width) <= 1)).toBe(true);
  expect(desktop.cards.every(card => card.questionFont === "15px" && card.questionLineHeight === "24px" && card.answerTop - card.questionBottom >= 20)).toBe(true);
  expect(desktop.cards.every(card => card.padding === "20px" && card.answerPadding === "16px")).toBe(true);
  const actions = cards.first().locator("[data-card-actions] button");
  await expect(actions).toHaveCount(3);
  await expect(cards.first().getByRole("link", { name: "Review" })).toHaveCount(0);
  for (const button of await actions.all()) {
    await expect(button).toHaveAccessibleName(/^(View|Edit|Delete)/);
    const box = await button.boundingBox();
    const icon = await button.locator("svg").boundingBox();
    expect([box?.width, box?.height, icon?.width, icon?.height]).toEqual([44, 44, 18, 18]);
  }
  const summaryBefore = await learnerPage.getByTestId("subject-overview-panel").evaluate(element => { const rect = element.getBoundingClientRect(); return { top: rect.top + document.querySelector("main")!.scrollTop, height: rect.height }; });
  const reminderBefore = await learnerPage.getByTestId("subject-review-reminder").evaluate(element => element.getBoundingClientRect().height);
  await learnerPage.getByRole("navigation", { name: "Subject flashcard pagination" }).getByRole("button", { name: "Next page" }).click();
  await expect(cards).toHaveCount(2);
  const summaryAfter = await learnerPage.getByTestId("subject-overview-panel").evaluate(element => { const rect = element.getBoundingClientRect(); return { top: rect.top + document.querySelector("main")!.scrollTop, height: rect.height }; });
  expect(summaryAfter.height).toBe(summaryBefore.height);
  expect(summaryAfter.top).toBe(summaryBefore.top);
  expect(await learnerPage.getByTestId("subject-review-reminder").evaluate(element => element.getBoundingClientRect().height)).toBe(reminderBefore);
  await learnerPage.getByTestId("subject-flashcards-workspace").screenshot({ path: "docs/ABII_V2/evidence/phase08c3-subject-workspace-preservation.png" });
  const search = subjectSearch;
  for (let count = 0; count <= 10; count += 1) {
    await search.fill(count === 0 ? "no matching count" : `count-${String(count).padStart(2, "0")}`);
    await expect(cards).toHaveCount(count);
  }
  await search.fill("no matching count");
  await expect(cards).toHaveCount(0);
  const emptySummary = await learnerPage.getByTestId("subject-overview-panel").boundingBox();
  const emptyReminder = await learnerPage.getByTestId("subject-review-reminder").boundingBox();
  expect(emptySummary?.height).toBe(summaryBefore.height);
  expect(emptyReminder?.height).toBe(reminderBefore);
  await expect(learnerPage.getByText("No flashcards match these filters.")).toBeVisible();
  await learnerPage.getByTestId("subject-flashcards-workspace").screenshot({ path: "docs/ABII_V2/evidence/phase08c3-subject-empty-filter-results.png" });
  await search.fill("");
  console.log("Phase 08C.3 Subject geometry", JSON.stringify(desktop));

  await expect(cards).toHaveCount(10);
  await learnerPage.locator("main").evaluate(element => { element.scrollTop = 0; });
  await learnerPage.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08c3-subject-summary-desktop-1440.png" });
  await learnerPage.getByTestId("subject-overview-panel").screenshot({ path: "docs/ABII_V2/evidence/phase08c3-subject-summary-panel.png" });
  for (const width of [320, 390, 768, 1024, 1440]) {
    await learnerPage.setViewportSize({ width, height: 950 });
    expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const summaryAtWidth = await learnerPage.getByTestId("subject-overview-panel").evaluate(element => {
      const summaryGrid = element.querySelector("[data-testid=subject-summary-grid]")!;
      const stats = [...element.querySelectorAll("[data-testid=subject-flashcard-stat], [data-testid=subject-due-stat]")].map(stat => stat.getBoundingClientRect());
      const mastery = element.querySelector("[data-testid=subject-mastery-group]")!.getBoundingClientRect();
      const modes = element.querySelector("[aria-label='Question type completion']")!;
      const labels = [...modes.querySelectorAll("span[aria-label]")].map(label => label.getBoundingClientRect());
      return { padding: getComputedStyle(element).padding, columns: getComputedStyle(summaryGrid).gridTemplateColumns.split(" ").length, stats: stats.map(rect => ({ x: rect.x, y: rect.y, width: rect.width, height: rect.height })), masteryY: mastery.y, modeColumns: getComputedStyle(modes).gridTemplateColumns.split(" ").length, labels, bounds: element.getBoundingClientRect() };
    });
    expect(Math.abs(summaryAtWidth.stats[0].width - summaryAtWidth.stats[1].width)).toBeLessThanOrEqual(1);
    expect(Math.abs(summaryAtWidth.stats[0].height - summaryAtWidth.stats[1].height)).toBeLessThanOrEqual(1);
    expect(summaryAtWidth.padding).toBe(width < 640 ? "16px" : "20px");
    expect(summaryAtWidth.columns).toBe(width < 640 ? 4 : 8);
    expect(summaryAtWidth.modeColumns).toBe(width < 640 ? 2 : 4);
    expect(summaryAtWidth.labels.every(label => label.left >= summaryAtWidth.bounds.left && label.right <= summaryAtWidth.bounds.right)).toBe(true);
    if (width >= 640) expect(summaryAtWidth.masteryY).toBe(summaryAtWidth.stats[0].y);
    else expect(summaryAtWidth.masteryY).toBeGreaterThan(summaryAtWidth.stats[0].y);
    const rowsAtWidth = await cards.evaluateAll(elements => elements.map(element => { const card = element.getBoundingClientRect(); const type = element.querySelector("[data-card-type]")!.getBoundingClientRect(); const actions = element.querySelector("[data-card-actions]")!.getBoundingClientRect(); return { x: card.x, width: card.width, typeCenter: type.y + type.height / 2, actionCenter: actions.y + actions.height / 2 }; }));
    expect(rowsAtWidth.every(row => Math.abs(row.x - rowsAtWidth[0].x) <= 1 && Math.abs(row.width - rowsAtWidth[0].width) <= 1)).toBe(true);
    expect(rowsAtWidth.every(row => Math.abs(row.typeCenter - row.actionCenter) <= 1)).toBe(true);
    if (width === 390) {
      await learnerPage.evaluate(() => {
        const main = document.querySelector("main")!;
        const overview = document.querySelector('[data-testid="subject-overview-panel"]')!;
        main.scrollTop += overview.getBoundingClientRect().top - 80;
      });
      await learnerPage.getByTestId("subject-overview-panel").locator("xpath=..").screenshot({ path: "docs/ABII_V2/evidence/phase08c3-subject-summary-mobile-390.png" });
      await learnerPage.locator("main").evaluate(element => { element.scrollTop = 0; });
      await cards.first().scrollIntoViewIfNeeded();
      await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08c3-subject-mobile-cards-390.png" });
    }
    if (width === 768) {
      await learnerPage.evaluate(() => {
        const main = document.querySelector("main")!;
        const overview = document.querySelector('[data-testid="subject-overview-panel"]')!;
        main.scrollTop += overview.getBoundingClientRect().top - 60;
      });
      await learnerPage.getByTestId("subject-overview-panel").locator("xpath=..").screenshot({ path: "docs/ABII_V2/evidence/phase08c3-subject-summary-tablet-768.png" });
    }
  }
});

test("@phase08c3 Subject summary preserves singular, caught-up, and empty states", async ({ learnerPage }) => {
  const fixture = await readFixture();
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  await learnerPage.setViewportSize({ width: 1440, height: 1100 });

  await waitForLearnerRoute(learnerPage, `/subjects/${fixture.singularDueSubjectId}`);
  await learnerPage.waitForLoadState("networkidle");
  await selectSubjectTab(learnerPage, "All Flashcards");
  await expect(learnerPage.getByTestId("subject-due-count")).toHaveText("1");
  await expect(learnerPage.getByTestId("subject-review-reminder").getByText("card due", { exact: true })).toBeVisible();

  const caughtUpPage = await learnerPage.context().newPage();
  await caughtUpPage.setViewportSize({ width: 1440, height: 1100 });
  await waitForLearnerRoute(caughtUpPage, `/subjects/${fixture.caughtUpSubjectId}`);
  await caughtUpPage.waitForLoadState("networkidle");
  await expect(caughtUpPage.getByText("A new way to organize this subject")).toBeVisible();
  await selectSubjectTab(caughtUpPage, "All Flashcards");
  await expect(caughtUpPage.getByTestId("subject-due-count")).toHaveCount(0);
  await expect(caughtUpPage.getByTestId("subject-review-reminder")).toContainText("All caught up!");
  await expect(caughtUpPage.getByTestId("subject-review-reminder").getByRole("link", { name: /Practice Again/ })).toBeVisible();
  await caughtUpPage.screenshot({ path: "docs/ABII_V2/evidence/phase08c3-subject-summary-caught-up.png" });
  await caughtUpPage.close();

  const emptyPage = await learnerPage.context().newPage();
  await emptyPage.setViewportSize({ width: 1440, height: 1100 });
  await waitForLearnerRoute(emptyPage, `/subjects/${fixture.emptyNoTopicSubjectId}`);
  await emptyPage.waitForLoadState("networkidle");
  await expect(emptyPage.getByText("A new way to organize this subject")).toBeVisible();
  await selectSubjectTab(emptyPage, "All Flashcards");
  await expect(emptyPage.getByTestId("subject-review-reminder")).toContainText("Your first review starts here.");
  await expect(emptyPage.getByTestId("subject-review-reminder").getByRole("button", { name: /Create a topic/ })).toBeVisible();
  await emptyPage.screenshot({ path: "docs/ABII_V2/evidence/phase08c3-subject-summary-empty.png" });
  await emptyPage.close();

  const partialMasteryPage = await learnerPage.context().newPage();
  await partialMasteryPage.setViewportSize({ width: 1440, height: 1100 });
  await waitForLearnerRoute(partialMasteryPage, `/subjects/${fixture.partialMasterySubjectId}`);
  await partialMasteryPage.waitForLoadState("networkidle");
  await expect(partialMasteryPage.getByText("A new way to organize this subject")).toBeVisible();
  await selectSubjectTab(partialMasteryPage, "All Flashcards");
  await expect(partialMasteryPage.getByTestId("subject-overall-mastery")).toHaveText("50%");
  await expect(partialMasteryPage.getByText("1 of 2 cards fully mastered")).toBeVisible();
  await partialMasteryPage.close();

  const completeMasteryPage = await learnerPage.context().newPage();
  await completeMasteryPage.setViewportSize({ width: 1440, height: 1100 });
  await waitForLearnerRoute(completeMasteryPage, `/subjects/${fixture.completeMasterySubjectId}`);
  await completeMasteryPage.waitForLoadState("networkidle");
  await expect(completeMasteryPage.getByText("A new way to organize this subject")).toBeVisible();
  await selectSubjectTab(completeMasteryPage, "All Flashcards");
  await expect(completeMasteryPage.getByTestId("subject-overall-mastery")).toHaveText("100%");
  await expect(completeMasteryPage.getByText("2 of 2 cards fully mastered")).toBeVisible();
  await completeMasteryPage.close();
});

test("@phase08c2 Topic Detail uses the same spacious cards and type selector", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  const fixture = await readFixture();
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  const topicRoute = `/subjects/${fixture.editorialSubjectId}/topics/${fixture.editorialTopicId}`;
  await learnerPage.goto(topicRoute, { waitUntil: "commit" });
  const loadingControls = learnerPage.locator('[data-skeleton-section="flashcard-controls"]');
  const sawLoading = await loadingControls.waitFor({ state: "visible", timeout: 1500 }).then(() => true).catch(() => false);
  if (sawLoading) await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08c2-topic-loading-skeleton.png" });
  await waitForLearnerRoute(learnerPage, topicRoute);
  const cards = learnerPage.getByTestId("flashcard-studio-list").locator("[data-studio-card]");
  await expect(cards).toHaveCount(10);
  const typeSelect = learnerPage.getByRole("combobox", { name: "All Types" });
  await expect(typeSelect).toHaveValue("all");
  await expect(typeSelect.locator("option").nth(0)).toHaveText("All Types · 12");
  await expect(typeSelect.locator("option").nth(1)).toHaveText("Standard · 11");
  await expect(typeSelect.locator("option").nth(2)).toHaveText("Enumeration · 1");
  await expect(learnerPage.getByRole("link", { name: /Study Topic/ })).toHaveAttribute("href", new RegExp(`topicId=${fixture.editorialTopicId}`));
  await expect(learnerPage.getByRole("button", { name: "Add Flashcard" })).toBeVisible();
  await expect(cards.first().locator("[data-card-topic]")).toHaveCount(0);
  const firstRow = await cards.first().boundingBox();
  const secondRow = await cards.nth(1).boundingBox();
  expect(firstRow?.x).toBe(secondRow?.x);
  expect(secondRow?.y).toBeGreaterThan(firstRow!.y + firstRow!.height);
  const topicToolbar = await learnerPage.getByTestId("topic-flashcard-toolbar").evaluate(element => [...element.children].map(child => child.getBoundingClientRect().width));
  expect(topicToolbar).toHaveLength(4);
  expect(topicToolbar.map(width => Math.round(width / topicToolbar.reduce((sum, value) => sum + value, 0) * 12))).toEqual([5, 2, 2, 3]);
  await learnerPage.locator('section[aria-labelledby="topic-cards-heading"]').screenshot({ path: "docs/ABII_V2/evidence/phase08c2-topic-editorial-list-desktop.png" });
  const search = learnerPage.getByRole("searchbox", { name: "Search topic flashcards" });
  for (let count = 0; count <= 10; count += 1) {
    await search.fill(count === 0 ? "no matching count" : `count-${String(count).padStart(2, "0")}`);
    await expect(cards).toHaveCount(count);
  }
  await search.fill("");
  await expect(cards).toHaveCount(10);
  await learnerPage.getByRole("navigation", { name: "Topic flashcard pagination" }).getByRole("button", { name: "Next page" }).click();
  await expect(cards).toHaveCount(2);
  await learnerPage.getByTestId("flashcard-studio-list").screenshot({ path: "docs/ABII_V2/evidence/phase08c2-topic-final-partial-page.png" });
  await learnerPage.getByRole("navigation", { name: "Topic flashcard pagination" }).getByRole("button", { name: "Previous page" }).click();
  await expect(cards).toHaveCount(10);
  await typeSelect.selectOption("items");
  await expect(cards).toHaveCount(1);
  await expect(cards.first().getByText("Enumeration", { exact: true })).toBeVisible();
  await typeSelect.selectOption("all");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await learnerPage.setViewportSize({ width, height: 900 });
    expect(await learnerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 390) expect(await cards.first().evaluate(element => getComputedStyle(element).padding)).toBe("16px");
    if (width === 390) await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08c2-topic-mobile-390.png" });
  }
  await learnerPage.getByRole("navigation", { name: "Topic flashcard pagination" }).getByRole("button", { name: "Next page" }).click();
  await expect(cards).toHaveCount(2);
  for (const remaining of [1, 10]) {
    await cards.first().getByRole("button", { name: /^Delete / }).click();
    await learnerPage.getByRole("alertdialog").getByRole("button", { name: "Delete flashcard" }).click();
    await expect(cards).toHaveCount(remaining);
  }
  await expect(learnerPage.getByRole("navigation", { name: "Topic flashcard pagination" })).toHaveCount(0);
});
