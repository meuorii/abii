import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";
import { mkdir, writeFile } from "node:fs/promises";

test("filed subject and topic navigation follows their actual folders", async ({ learnerPage }) => {
  const fixture = await readFixture();
  await learnerPage.setViewportSize({ width: 1440, height: 900 });
  await waitForLearnerRoute(learnerPage, `/subjects/${fixture.subjectId}/topics/${fixture.topicId}`);
  await mkdir("docs/ABII_V2/evidence/phase08e", { recursive: true });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08e/topic-detail-breadcrumb-desktop-1440.png" });
  const breadcrumb = learnerPage.getByRole("navigation", { name: "Breadcrumb" });
  await expect(breadcrumb.getByRole("link", { name: "Biology", exact: true })).toHaveAttribute("href", `/subjects/folders/${fixture.subjectFolderId}`);
  await expect(breadcrumb.getByRole("link", { name: "Cellular Biology", exact: true })).toHaveAttribute("href", `/subjects/${fixture.subjectId}/folders/${fixture.folderId}`);
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await expect(breadcrumb.getByRole("link", { name: "Back to Cellular Biology" })).toBeVisible();
  const box = await breadcrumb.getByRole("link", { name: "Back to Cellular Biology" }).boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08e/subjects-navigation-mobile-390.png" });
});

test("overall mastery chart has space for an enlarged responsive donut", async ({ learnerPage }) => {
  await learnerPage.setViewportSize({ width: 1440, height: 900 });
  await waitForLearnerRoute(learnerPage, "/progress");
  const chart = learnerPage.getByRole("img", { name: /Overall mastery .*requirements complete/ });
  await expect(chart).toBeVisible();
  expect((await chart.boundingBox())!.height).toBeGreaterThanOrEqual(280);
  await mkdir("docs/ABII_V2/evidence/phase08e", { recursive: true });
  await chart.screenshot({ path: "docs/ABII_V2/evidence/phase08e/progress-overall-mastery-desktop-1440.png" });
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await chart.screenshot({ path: "docs/ABII_V2/evidence/phase08e/progress-overall-mastery-mobile-390.png" });
});


test("completion question-type tiles filter the saved review", async ({ learnerPage }) => {
  const fixture = await readFixture();
  expect(fixture.phase08eCompletedSessionId).toBeTruthy();
  await learnerPage.setViewportSize({ width: 1440, height: 900 });
  await learnerPage.goto(`/review/quiz/${fixture.phase08eCompletedSessionId}`);
  const tile = learnerPage.getByRole("button", { name: /Identification.*1\/1 correct/ });
  await expect(tile).toBeVisible();
  await mkdir("docs/ABII_V2/evidence/phase08e", { recursive: true });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08e/quiz-completion-desktop-1440.png" });
  await tile.click();
  await expect(tile).toHaveAttribute("aria-pressed", "true");
  await tile.locator("xpath=ancestor::section").screenshot({ path: "docs/ABII_V2/evidence/phase08e/completion-performance-filter-selected.png" });
  await expect(learnerPage.getByText("Name two cell structures.")).toHaveCount(0);
  await tile.click();
  await expect(learnerPage.getByText("Name two cell structures.")).toBeVisible();
  const next = learnerPage.getByRole("heading", { name: "What’s Next?" }).locator("xpath=ancestor::section");
  await expect(next.getByRole("link", { name: /Study This Subject/ })).toHaveAttribute("href", `/subjects/${fixture.subjectId}`);
  await next.screenshot({ path: "docs/ABII_V2/evidence/phase08e/completion-whats-next-panel.png" });
  await next.getByRole("link", { name: /View Progress/ }).click();
  await expect(learnerPage).toHaveURL(/\/progress$/);
  expect(await learnerPage.evaluate(() => window.scrollY)).toBe(0);
});

test("unfiled and filed detail routes use deterministic parents", async ({ learnerPage }) => {
  const fixture = await readFixture();
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  for (const [route, label, href] of [
    [`/subjects/${fixture.subjectId}`, "Biology", `/subjects/folders/${fixture.subjectFolderId}`],
    [`/subjects/${fixture.unfiledSubjectId}`, "My Subjects", "/subjects"],
    [`/subjects/${fixture.subjectId}/folders/${fixture.folderId}`, "Long Synthetic Biology Subject Name for Responsive Testing", `/subjects/${fixture.subjectId}`],
    [`/subjects/${fixture.subjectId}/topics/${fixture.unfiledTopicId}`, "Long Synthetic Biology Subject Name for Responsive Testing", `/subjects/${fixture.subjectId}`],
  ]) {
    await waitForLearnerRoute(learnerPage, route);
    await expect(learnerPage.getByRole("link", { name: `Back to ${label}` })).toHaveAttribute("href", href);
  }
});

test("mobile quiz back control protects an unfinished answer", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  const fixture = await readFixture();
  const response = await learnerPage.request.post("/api/quiz/start", { data: { scope: "topic", subjectId: fixture.secondSubjectId, topicId: fixture.singleQuestionTopicId, type: "identification", reviewFilter: "all" } });
  expect(response.status()).toBe(201);
  const { sessionId } = await response.json() as { sessionId: string };
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await waitForLearnerRoute(learnerPage, `/review/quiz/${sessionId}`);
  await learnerPage.getByLabel("Your answer").fill("unfinished draft");
  await learnerPage.getByRole("button", { name: "Back to Review" }).click();
  await expect(learnerPage.getByRole("dialog", { name: "Leave this quiz?" })).toBeVisible();
  await learnerPage.getByRole("button", { name: "Keep Learning" }).click();
  await expect(learnerPage.getByLabel("Your answer")).toHaveValue("unfinished draft");
});

test("progress keeps the desktop shell anchored while its content scrolls", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  await learnerPage.setViewportSize({ width: 1440, height: 900 });
  await waitForLearnerRoute(learnerPage, "/progress");
  const main = learnerPage.getByRole("main", { name: "Application content" });
  const measure = () => learnerPage.evaluate(() => {
    const main = document.querySelector<HTMLElement>('main[data-authenticated-motion]')!;
    const rect = (element: Element | null) => { const r = element!.getBoundingClientRect(); return { top: r.top, left: r.left, width: r.width, height: r.height }; };
    return { windowY: window.scrollY, documentTop: document.documentElement.scrollTop, scrollingTop: document.scrollingElement!.scrollTop, documentHeight: document.documentElement.scrollHeight, documentClient: document.documentElement.clientHeight, bodyOverflow: getComputedStyle(document.body).overflow, mainTop: main.scrollTop, mainHeight: main.scrollHeight, mainClient: main.clientHeight, header: rect(document.querySelector('header')), sidebar: rect(document.querySelector('aside')), shell: rect(main.parentElement) };
  });
  const measurements = [await measure()];
  await main.hover();
  for (let i = 0; i < 5; i++) await learnerPage.mouse.wheel(0, 1800);
  await expect.poll(async () => (await measure()).mainTop).toBeGreaterThan(100);
  measurements.push(await measure());
  for (const period of ["30 days", "90 days", "7 days"]) {
    await learnerPage.getByRole("button", { name: period }).click();
    measurements.push(await measure());
  }
  await learnerPage.setViewportSize({ width: 1024, height: 900 });
  await learnerPage.setViewportSize({ width: 1440, height: 900 });
  measurements.push(await measure());
  await learnerPage.goto("/review");
  await learnerPage.goBack();
  await expect(learnerPage).toHaveURL(/\/progress$/);
  measurements.push(await measure());
  await learnerPage.goForward();
  await learnerPage.goBack();
  await learnerPage.reload();
  await expect(learnerPage).toHaveURL(/\/progress$/);
  measurements.push(await measure());
  await mkdir("docs/ABII_V2/evidence/phase08e", { recursive: true });
  await writeFile("docs/ABII_V2/evidence/phase08e/scroll-geometry.json", JSON.stringify(measurements, null, 2));
  for (const item of measurements) expect(item.windowY).toBe(0);
  expect(Math.abs(measurements[0].header.top - measurements[1].header.top)).toBeLessThanOrEqual(1);
  expect(Math.abs(measurements[0].sidebar.top - measurements[1].sidebar.top)).toBeLessThanOrEqual(1);
});
