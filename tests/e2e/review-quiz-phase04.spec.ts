import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

async function finishMotion(page: import("@playwright/test").Page) {
  await page.evaluate(() => Promise.all(document.getAnimations().filter(animation => animation.playState === "running" && animation.effect?.getComputedTiming().iterations !== Infinity).map(animation => Promise.race([animation.finished.catch(() => undefined), new Promise<void>((resolve) => setTimeout(resolve, 2000))]))));
}

async function revealPageForEvidence(page: import("@playwright/test").Page) {
  const main = page.getByRole("main", { name: "Application content" });
  await main.evaluate(async (element) => {
    const scroller = element as HTMLElement;
    for (let top = 0; top < scroller.scrollHeight; top += 500) {
      scroller.scrollTo({ top, behavior: "instant" });
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    }
    scroller.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForTimeout(700);
  await finishMotion(page);
}

async function noHorizontalOverflow(page: import("@playwright/test").Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

async function submitIdentification(page: import("@playwright/test").Page, answer: string | string[]) {
  const inputs = page.locator('section[aria-labelledby="question-heading"] form input:not([type="checkbox"])');
  const count = await inputs.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    const value = Array.isArray(answer) ? answer[index] ?? "" : answer;
    await inputs.nth(index).fill(value);
  }
  await page.getByRole("button", { name: /Submit Answer/ }).click();
}

async function submitFixtureAnswer(page: import("@playwright/test").Page, fixture: { standardAnswer: string; itemsAnswer: string[] }) {
  const prompt = (await page.locator("#question-heading").innerText()).toLowerCase();
  const answer = prompt.includes("basic unit") ? fixture.standardAnswer : prompt.includes("cell structures") ? fixture.itemsAnswer : undefined;
  expect(answer).toBeDefined();
  await submitIdentification(page, answer!);
}

test("@phase4 Review, Setup, and Quiz workspace match the refined responsive layouts", async ({ learnerPage }) => {
  test.setTimeout(180_000);
  const fixture = await readFixture();
  const browserErrors: string[] = [];
  learnerPage.on("pageerror", (error) => browserErrors.push(error.message));
  learnerPage.on("console", (message) => { if (message.type() === "error") browserErrors.push(message.text()); });
  await mkdir("docs/ABII_V2/evidence", { recursive: true });

  await learnerPage.setViewportSize({ width: 1440, height: 1800 });
  await waitForLearnerRoute(learnerPage, "/review");
  const overviewStats = learnerPage.locator('[aria-label="Review statistics"] [data-learner-stat-card]');
  await expect(overviewStats).toHaveCount(4);
  const overviewValues = await overviewStats.locator("[data-stat-value]").evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
  expect(Math.max(...overviewValues) - Math.min(...overviewValues)).toBeLessThanOrEqual(1);
  await expect(learnerPage.getByRole("heading", { name: "Continue Learning" })).toBeVisible();
  await expect(learnerPage.getByText("0 unfinished sessions")).toBeVisible();
  await expect(learnerPage.getByText("No unfinished sessions")).toBeVisible();
  await expect(learnerPage.getByRole("link", { name: "Start New Quiz" })).toBeVisible();
  const practice = learnerPage.locator('section[aria-labelledby="today-practice-title"]');
  const progress = learnerPage.locator('section[aria-labelledby="review-progress-title"]');
  const queue = learnerPage.locator('section[aria-labelledby="due-review-queue-title"]');
  const desktopPair = await Promise.all([practice.boundingBox(), progress.boundingBox()]);
  expect(desktopPair[0]).not.toBeNull();
  expect(desktopPair[1]).not.toBeNull();
  expect(Math.abs(desktopPair[0]!.y - desktopPair[1]!.y)).toBeLessThanOrEqual(2);
  expect(Math.abs((desktopPair[0]!.y + desktopPair[0]!.height) - (desktopPair[1]!.y + desktopPair[1]!.height))).toBeLessThanOrEqual(2);
  await expect(queue.getByRole("heading", { name: "Due Review Queue" })).toBeVisible();
  await expect(queue.getByText("7 due", { exact: true })).toBeVisible();
  await expect(queue.getByText("What is a tectonic plate?")).toHaveCount(0);
  await expect(queue.getByText("Showing 7 of 7 due cards")).toBeVisible();
  await expect(queue.getByText("2 due cards have incomplete review details, so their reasons are listed as unclassified.")).toBeVisible();
  const categoryStats = queue.locator('[aria-label="Due review categories"] > div');
  await expect(categoryStats).toHaveCount(3);
  await expect(categoryStats.nth(0)).toContainText("New Cards");
  await expect(categoryStats.nth(0)).toContainText("2");
  await expect(categoryStats.nth(1)).toContainText("Scheduled Review");
  await expect(categoryStats.nth(1)).toContainText("2");
  await expect(categoryStats.nth(2)).toContainText("Needs Practice");
  await expect(categoryStats.nth(2)).toContainText("1");
  await queue.getByRole("button", { name: "Needs Practice" }).click();
  await expect(queue.getByText("How are cells grouped?")).toHaveCount(1);
  await expect(queue.getByText("What is the basic unit of life?")).toHaveCount(0);
  await queue.getByRole("button", { name: "Scheduled Review" }).click();
  const topicGroup = queue.locator("details").filter({ hasText: "Long Synthetic Topic Name for Hero Wrapping Checks" });
  await expect(topicGroup).toHaveCount(1);
  await topicGroup.locator("summary").click();
  await expect(queue.getByText("What is the basic unit of life?")).toBeVisible();
  await expect(queue.getByText("Name two cell structures.")).toBeVisible();
  const scopedReviewLink = topicGroup.getByRole("link", { name: "Review Due Cards in Topic" });
  await expect(scopedReviewLink).toHaveAttribute("href", `/review/setup?subjectId=${fixture.subjectId}&topicId=${fixture.topicId}&reviewFilter=due`);
  await queue.getByRole("button", { name: "All", exact: true }).click();
  await expect(queue.getByText("Correct answers are scheduled again in 24 hours; incorrect answers become available after 10 minutes.")).toBeVisible();
  expect(await learnerPage.locator('section[aria-label="Review statistics"] article').count()).toBe(4);
  await expect(learnerPage.getByRole("link", { name: "Start Due Review" })).toHaveAttribute("href", "/review/setup?reviewFilter=due");
  await expect(learnerPage.getByRole("link", { name: "Custom Review" })).toHaveAttribute("href", "/review/setup");
  await expect(progress.locator("canvas")).toHaveCount(1);
  await revealPageForEvidence(learnerPage);
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase04-due-review-queue-1440.png", fullPage: true });

  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await waitForLearnerRoute(learnerPage, "/review");
  const mobileOrder = await Promise.all([
    learnerPage.locator('section[aria-labelledby="today-practice-title"]').evaluate((element) => element.getBoundingClientRect().top),
    learnerPage.locator('section[aria-labelledby="review-progress-title"]').evaluate((element) => element.getBoundingClientRect().top),
    learnerPage.locator('section[aria-labelledby="due-review-queue-title"]').evaluate((element) => element.getBoundingClientRect().top),
    learnerPage.getByRole("heading", { name: "Continue Learning" }).evaluate((element) => element.closest("section")!.getBoundingClientRect().top),
    learnerPage.locator('section[aria-labelledby="recent-subjects-title"]').evaluate((element) => element.getBoundingClientRect().top),
    learnerPage.locator('section[aria-labelledby="review-topics-title"]').evaluate((element) => element.getBoundingClientRect().top),
  ]);
  expect(mobileOrder[0]).toBeLessThan(mobileOrder[1]);
  expect(mobileOrder[1]).toBeLessThan(mobileOrder[2]);
  expect(mobileOrder[2]).toBeLessThan(mobileOrder[3]);
  expect(mobileOrder[3]).toBeLessThan(mobileOrder[4]);
  expect(mobileOrder[4]).toBeLessThan(mobileOrder[5]);
  await noHorizontalOverflow(learnerPage, 390);
  await revealPageForEvidence(learnerPage);
  await queue.evaluate((element) => {
    const scroller = element.closest("main") as HTMLElement;
    const top = element.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    scroller.scrollTo({ top, behavior: "instant" });
  });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase04-due-review-queue-390.png" });
  await learnerPage.setViewportSize({ width: 768, height: 1024 });
  await noHorizontalOverflow(learnerPage, 768);
  await learnerPage.setViewportSize({ width: 320, height: 844 });
  await noHorizontalOverflow(learnerPage, 320);
  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  const queueTopicGroup = queue.locator("details").filter({ hasText: "Long Synthetic Topic Name for Hero Wrapping Checks" });
  await queueTopicGroup.locator("summary").click();
  await queueTopicGroup.getByRole("link", { name: "Review Due Cards in Topic" }).click();
  await expect(learnerPage).toHaveURL(new RegExp(`/review/setup\\?subjectId=${fixture.subjectId}\\&topicId=${fixture.topicId}\\&reviewFilter=due`));
  await expect(learnerPage.getByRole("radio", { name: "Due Review" })).toBeChecked();
  await expect(learnerPage.getByRole("radio", { name: "Specific Topic" })).toHaveAttribute("aria-checked", "true");

  const setupPage = await learnerPage.context().newPage();
  setupPage.setDefaultTimeout(8_000);
  setupPage.setDefaultNavigationTimeout(45_000);
  setupPage.on("pageerror", (error) => browserErrors.push(error.message));
  setupPage.on("console", (message) => { if (message.type() === "error") browserErrors.push(message.text()); });
  await setupPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(setupPage, "/review/setup");
  const filter = setupPage.locator('section[aria-labelledby="choose-review-filter"]');
  const scope = setupPage.locator('section[aria-labelledby="choose-scope"]');
  const modes = setupPage.locator('section[aria-labelledby="choose-type"]');
  const summary = setupPage.locator('section[aria-labelledby="quiz-summary-title"]');
  const scopeMastery = setupPage.locator('section[aria-labelledby="scope-mastery-title"]');
  await expect(filter).toBeVisible();
  await expect(scope).toBeVisible();
  await expect(modes).toBeVisible();
  await expect(summary).toBeVisible();
  await expect(scopeMastery).toBeVisible();
  const reviewFilterRadios = filter.locator('input[type="radio"]');
  await expect(reviewFilterRadios).toHaveCount(2);
  await reviewFilterRadios.nth(0).focus();
  await reviewFilterRadios.nth(0).press("ArrowRight");
  await expect(reviewFilterRadios.nth(1)).toBeChecked();
  const selectedRadioStyle = await reviewFilterRadios.nth(1).evaluate((element) => {
    const style = getComputedStyle(element);
    const dot = getComputedStyle(element, "::before");
    return { surface: style.backgroundColor, ring: style.borderColor, dot: dot.backgroundColor };
  });
  expect(selectedRadioStyle).toEqual({ surface: "rgb(255, 232, 239)", ring: "rgb(248, 118, 156)", dot: "rgb(248, 118, 156)" });
  const unselectedRadioStyle = await reviewFilterRadios.nth(0).evaluate((element) => {
    const style = getComputedStyle(element);
    const dot = getComputedStyle(element, "::before");
    return { surface: style.backgroundColor, ring: style.borderColor, dot: dot.backgroundColor };
  });
  expect(unselectedRadioStyle).toEqual({ surface: "rgb(255, 255, 255)", ring: "rgb(232, 221, 225)", dot: "rgba(0, 0, 0, 0)" });
  await revealPageForEvidence(setupPage);
  await setupPage.screenshot({ path: "docs/ABII_V2/evidence/phase04-review-filter-radio-1440.png", fullPage: true });
  await reviewFilterRadios.nth(1).press("ArrowLeft");
  await expect(reviewFilterRadios.nth(0)).toBeChecked();
  const [filterBox, scopeBox, modeBox, summaryBox] = await Promise.all([filter.boundingBox(), scope.boundingBox(), modes.boundingBox(), summary.boundingBox()]);
  expect(filterBox && scopeBox && modeBox && summaryBox).toBeTruthy();
  expect(Math.abs(filterBox!.width / scopeBox!.width - 5 / 7)).toBeLessThan(0.04);
  expect(Math.abs(modeBox!.width / summaryBox!.width - 2)).toBeLessThan(0.08);
  await expect(summary.getByText("Eligible questions", { exact: true })).toHaveCount(1);
  await setupPage.getByRole("radio", { name: "Specific Subject" }).click();
  await expect(setupPage.locator("select").nth(0)).toBeVisible();
  await setupPage.locator("select").nth(0).selectOption(fixture.subjectId);
  await expect(summary.getByText("Long Synthetic Biology Subject Name for Responsive Testing")).toBeVisible();
  await setupPage.getByRole("radio", { name: "Specific Topic" }).click();
  await expect(setupPage.locator("select").nth(1)).toBeVisible();
  await setupPage.locator("select").nth(1).selectOption(fixture.topicId);
  await expect(summary.getByText("Long Synthetic Topic Name for Hero Wrapping Checks")).toBeVisible();
  await revealPageForEvidence(setupPage);
  await setupPage.screenshot({ path: "docs/ABII_V2/evidence/phase04-review-setup-1440.png", fullPage: true });

  const mobileSetupPage = await learnerPage.context().newPage();
  mobileSetupPage.setDefaultNavigationTimeout(45_000);
  await mobileSetupPage.setViewportSize({ width: 390, height: 844 });
  await waitForLearnerRoute(mobileSetupPage, "/review/setup");
  await noHorizontalOverflow(mobileSetupPage, 390);
  await revealPageForEvidence(mobileSetupPage);
  await mobileSetupPage.screenshot({ path: "docs/ABII_V2/evidence/phase04-review-setup-390.png", fullPage: true });
  await mobileSetupPage.setViewportSize({ width: 320, height: 844 });
  await noHorizontalOverflow(mobileSetupPage, 320);
  await mobileSetupPage.close();

  await scope.locator('button[role="radio"]').nth(0).click();
  const modesToExercise = ["Multiple Choice", "Identification", "True or False", "Mixed / Random"];
  await expect(modes.locator('button[role="radio"]')).toHaveCount(4);
  for (const [modeIndex, mode] of modesToExercise.entries()) {
    const modeButton = modes.locator('button[role="radio"]').nth(modeIndex);
    await expect(modeButton, `${mode} is present`).toHaveAttribute("aria-disabled", "false");
    await modeButton.click();
    await expect(summary.getByText(mode, { exact: true })).toBeVisible();
  }
  await modes.locator('button[role="radio"]').nth(0).click();
  await setupPage.getByRole("button", { name: /Start Review/ }).click();
  await expect(setupPage).toHaveURL(/\/review\/quiz\//, { timeout: 45_000 });
  await expect(setupPage.getByRole("heading", { name: "Next Up" })).toBeVisible();
  const multipleChoiceSession = setupPage.url();
  const letter = setupPage.locator('section[aria-labelledby="question-heading"]').getByRole("radio").first().locator("span").first();
  await expect(letter).toBeVisible();
  const colors = await letter.evaluate((element) => ({ background: getComputedStyle(element).backgroundColor, color: getComputedStyle(element).color }));
  expect(colors).toEqual({ background: "rgb(255, 232, 239)", color: "rgb(248, 118, 156)" });
  const workspace = setupPage.locator('section[aria-labelledby="question-heading"]');
  const sidebar = setupPage.locator('aside[aria-label="Quiz session details"]');
  const thisSession = setupPage.locator('section[aria-labelledby="session-progress-title"]');
  const sessionStats = thisSession.locator("[data-learner-stat-card]");
  await expect(sessionStats).toHaveCount(2);
  await expect(thisSession.getByRole("progressbar", { name: "Cards mastered in this quiz mode" })).toBeVisible();
  const nextUp = setupPage.locator('section[aria-labelledby="next-up-title"]');
  const boxes = await Promise.all([workspace.boundingBox(), sidebar.boundingBox(), thisSession.boundingBox(), nextUp.boundingBox()]);
  expect(boxes.every(Boolean)).toBeTruthy();
  expect(Math.abs(boxes[0]!.y - boxes[1]!.y)).toBeLessThanOrEqual(2);
  expect(Math.abs(boxes[0]!.y + boxes[0]!.height - (boxes[1]!.y + boxes[1]!.height))).toBeLessThanOrEqual(3);
  expect(Math.abs(boxes[2]!.y + boxes[2]!.height + 16 - boxes[3]!.y)).toBeLessThanOrEqual(2);
  expect(Math.abs(boxes[0]!.y + boxes[0]!.height - (boxes[3]!.y + boxes[3]!.height))).toBeLessThanOrEqual(3);
  await expect(nextUp.locator("li").first().locator("span").first()).toHaveText(/^2\.$/);
  await setupPage.setViewportSize({ width: 1440, height: 1400 });
  await revealPageForEvidence(setupPage);
  await setupPage.screenshot({ path: "docs/ABII_V2/evidence/phase04-quiz-session-1440.png", fullPage: true });

  await setupPage.setViewportSize({ width: 768, height: 1024 });
  await expect(setupPage.getByRole("heading", { name: "Next Up" })).toBeHidden();
  await noHorizontalOverflow(setupPage, 768);
  await setupPage.setViewportSize({ width: 390, height: 844 });
  await expect(setupPage.getByRole("heading", { name: "Next Up" })).toBeHidden();
  await noHorizontalOverflow(setupPage, 390);
  await revealPageForEvidence(setupPage);
  await setupPage.screenshot({ path: "docs/ABII_V2/evidence/phase04-quiz-session-390.png", fullPage: true });
  await setupPage.setViewportSize({ width: 320, height: 844 });
  await noHorizontalOverflow(setupPage, 320);
  expect(setupPage.url()).toBe(multipleChoiceSession);

  await expect(learnerPage.locator("select").nth(0)).toHaveValue(fixture.subjectId);
  await expect(learnerPage.locator("select").nth(1)).toHaveValue(fixture.topicId);
  await learnerPage.locator('section[aria-labelledby="choose-type"] button[role="radio"]').nth(1).click();
  await learnerPage.getByRole("button", { name: /Start Review/ }).click();
  await expect(learnerPage).toHaveURL(/\/review\/quiz\//, { timeout: 45_000 });
  const adaptiveCard = learnerPage.locator('[data-testid="adaptive-quiz-card"]');
  await expect(adaptiveCard.getByRole("heading", { name: "Next Up" })).toBeVisible();
  await expect(learnerPage.locator('section[aria-labelledby="session-progress-title"]')).toContainText("2/2");
  await expect(adaptiveCard).toContainText("1 remaining");
  const firstUpcomingNumber = adaptiveCard.locator("li").first().locator("span").first();
  await expect(firstUpcomingNumber).toHaveText(/^2\.$/);
  await submitFixtureAnswer(learnerPage, fixture);
  await learnerPage.getByRole("button", { name: /Next Question/ }).click();
  await submitFixtureAnswer(learnerPage, fixture);
  await expect(adaptiveCard.getByRole("heading", { name: "Ready to Finish" })).toBeVisible();
  await expect(adaptiveCard.getByText("Look how far you've come!")).toBeVisible();
  await expect(adaptiveCard).toContainText("2/2 cards mastered");
  await expect(adaptiveCard).toContainText("The server confirms completion when you continue.");
  await learnerPage.setViewportSize({ width: 1440, height: 1400 });
  await revealPageForEvidence(learnerPage);
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase04-quiz-adaptive-ready-1440.png", fullPage: true });
  await learnerPage.getByRole("button", { name: /Finish Round/ }).click();
  await expect(learnerPage.getByRole("heading", { name: /You did it!/ })).toBeVisible({ timeout: 45_000 });
  await expect(learnerPage.locator('[aria-label="Quiz summary statistics"] [data-learner-stat-card]')).toHaveCount(4);
  await expect(learnerPage.locator("section").filter({ has: learnerPage.getByRole("heading", { name: "Your Quiz Results" }) }).locator("[data-learner-stat-card]")).toHaveCount(3);

  const finalQuestionPage = await learnerPage.context().newPage();
  finalQuestionPage.on("pageerror", (error) => browserErrors.push(error.message));
  finalQuestionPage.on("console", (message) => { if (message.type() === "error") browserErrors.push(message.text()); });
  await finalQuestionPage.setViewportSize({ width: 1440, height: 1000 });
  await waitForLearnerRoute(finalQuestionPage, `${fixture.baseURL}/review/setup?subjectId=${fixture.secondSubjectId}&topicId=${fixture.singleQuestionTopicId}`);
  await finalQuestionPage.locator('section[aria-labelledby="choose-type"] button[role="radio"]').nth(1).click();
  await finalQuestionPage.getByRole("button", { name: /Start Review/ }).click();
  await expect(finalQuestionPage).toHaveURL(/\/review\/quiz\//, { timeout: 45_000 });
  const finalCard = finalQuestionPage.locator('[data-testid="adaptive-quiz-card"]');
  await expect(finalCard.getByRole("heading", { name: "Final Question" })).toBeVisible();
  await expect(finalCard.getByText("One last question!")).toBeVisible();
  await expect(finalCard).toContainText("Your saved answer determines what happens next.");
  await expect(finalCard.getByRole("heading", { name: "Ready to Finish" })).toHaveCount(0);
  await finalQuestionPage.close();

  await setupPage.setViewportSize({ width: 1440, height: 1000 });
  await setupPage.goto(`${fixture.baseURL}/review/setup?subjectId=${fixture.subjectId}&topicId=${fixture.topicId}`);
  const retryIdentification = setupPage.locator('section[aria-labelledby="choose-type"] button[role="radio"]').nth(1);
  await expect(retryIdentification).toBeVisible();
  await retryIdentification.click();
  await setupPage.getByRole("button", { name: /Start Review/ }).click();
  await expect(setupPage).toHaveURL(/\/review\/quiz\//, { timeout: 45_000 });
  const retryAdaptiveCard = setupPage.locator('[data-testid="adaptive-quiz-card"]');
  await expect(setupPage.locator('section[aria-labelledby="session-progress-title"]')).toContainText("2/2");
  await expect(retryAdaptiveCard.getByRole("heading", { name: "Next Up" })).toBeVisible();
  await submitIdentification(setupPage, "definitely not the saved answer");
  await setupPage.getByRole("button", { name: /Next Question/ }).click();
  await submitIdentification(setupPage, "definitely not the saved answer");
  await expect(retryAdaptiveCard.getByRole("heading", { name: "Next Round" })).toBeVisible();
  await expect(retryAdaptiveCard).toContainText("2 cards pending");
  await expect(retryAdaptiveCard).toContainText("3 consecutive correct answers");
  const retryBoxes = await Promise.all([
    setupPage.locator('section[aria-labelledby="question-heading"]').boundingBox(),
    setupPage.locator('section[aria-labelledby="session-progress-title"]').boundingBox(),
    retryAdaptiveCard.boundingBox(),
  ]);
  expect(retryBoxes.every(Boolean)).toBeTruthy();
  expect(Math.abs(retryBoxes[0]!.y + retryBoxes[0]!.height - (retryBoxes[2]!.y + retryBoxes[2]!.height))).toBeLessThanOrEqual(3);
  expect(Math.abs(retryBoxes[1]!.y + retryBoxes[1]!.height + 16 - retryBoxes[2]!.y)).toBeLessThanOrEqual(2);
  await revealPageForEvidence(setupPage);
  await setupPage.getByRole("heading", { name: "Review Ready" }).waitFor({ state: "hidden" });
  await retryAdaptiveCard.screenshot({ path: "docs/ABII_V2/evidence/phase04-quiz-adaptive-next-round-1440.png" });
  await setupPage.getByRole("button", { name: /Finish Round/ }).click();
  await expect(setupPage.locator('section[aria-label="Quiz progress"]')).toContainText("Round 2", { timeout: 45_000 });
  await expect(retryAdaptiveCard.getByRole("heading", { name: "Next Up" })).toBeVisible();
  await expect(retryAdaptiveCard.locator("li").first().locator("span").first()).toHaveText(/^2\.$/);

  const browser = learnerPage.context().browser();
  expect(browser).not.toBeNull();
  const emptyContext = await browser!.newContext();
  await emptyContext.addCookies([{ name: "abii_session", value: fixture.emptyToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);
  const emptyPage = await emptyContext.newPage();
  emptyPage.on("pageerror", (error) => browserErrors.push(error.message));
  emptyPage.on("console", (message) => { if (message.type() === "error") browserErrors.push(message.text()); });
  await emptyPage.setViewportSize({ width: 390, height: 844 });
  await waitForLearnerRoute(emptyPage, "/review");
  const emptyQueue = emptyPage.locator('section[aria-labelledby="due-review-queue-title"]');
  await expect(emptyQueue.getByText("0 due", { exact: true })).toBeVisible();
  await expect(emptyQueue.getByText("Create flashcards in My Subjects, then return here when you're ready to review.")).toBeVisible();
  await expect(emptyPage.getByRole("heading", { name: "Continue Learning" })).toBeVisible();
  await expect(emptyPage.getByText("What is the basic unit of life?")).toHaveCount(0);
  await noHorizontalOverflow(emptyPage, 390);
  await emptyContext.close();

  expect(browserErrors.filter((error) => /GraphicComponent|echarts/i.test(error))).toEqual([]);
  expect(browserErrors).toEqual([]);
});

test("@phase04-refinement saved True or False feedback and mastery circles stay correct", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  const fixture = await readFixture();
  await learnerPage.setViewportSize({ width: 1440, height: 1000 });
  const startResponse = await learnerPage.request.post(`${fixture.baseURL}/api/quiz/start`, {
    data: { scope: "topic", subjectId: fixture.secondSubjectId, topicId: fixture.singleQuestionTopicId, type: "true-false", reviewFilter: "all" },
  });
  expect(startResponse.status()).toBe(201);
  const { sessionId } = await startResponse.json() as { sessionId: string };
  await waitForLearnerRoute(learnerPage, `${fixture.baseURL}/review/quiz/${sessionId}`);

  const feedback = learnerPage.locator(".quiz-answer-feedback");
  await expect(feedback).toHaveCount(0);

  const assertCircleSize = async (group: import("@playwright/test").Locator, size: number) => {
    const dimensions = await group.locator(":scope > span").evaluateAll((nodes) => nodes.map((node) => {
      const { width, height } = node.getBoundingClientRect();
      return { width, height };
    }));
    expect(dimensions.length).toBeGreaterThan(0);
    for (const dimension of dimensions) {
      expect(dimension.width).toBe(size);
      expect(dimension.height).toBe(size);
    }
  };

  await waitForLearnerRoute(learnerPage, `${fixture.baseURL}/subjects/${fixture.subjectId}`);
  await learnerPage.getByRole("tab", { name: "All Flashcards" }).click();
  await assertCircleSize(learnerPage.getByLabel("Question type completion").first(), 28);
  await learnerPage.getByRole("tab", { name: "Progress" }).click();
  await assertCircleSize(learnerPage.getByLabel("Question type completion").last(), 36);
  await waitForLearnerRoute(learnerPage, "/subjects");
  await assertCircleSize(learnerPage.getByLabel("Mastery by question type").first(), 32);
});
