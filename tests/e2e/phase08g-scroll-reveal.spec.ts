import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

test("@phase08g authenticated learner routes reveal content from the learner scroll root", async ({ learnerPage }) => {
  test.setTimeout(180_000);
  const fixture = await readFixture();
  const routes = [
    "/dashboard", "/subjects", `/subjects/folders/${fixture.subjectFolderId}`,
    `/subjects/${fixture.subjectId}`, `/subjects/${fixture.subjectId}/folders/${fixture.folderId}`,
    `/subjects/${fixture.subjectId}/topics/${fixture.topicId}`, "/review", "/review/setup",
    "/progress", "/badges", "/profile", "/settings", "/notifications",
  ];
  for (const route of routes) {
    await waitForLearnerRoute(learnerPage, route);
    const targets = learnerPage.locator("main .abii-motion-reveal, main [data-motion-reveal='true'], main [data-studio-card], main [data-notification-id]");
    expect(await targets.count(), `reveal target missing on ${route}`).toBeGreaterThan(0);
    await targets.first().scrollIntoViewIfNeeded();
    await expect(targets.first()).toBeVisible();
    await expect(targets.first()).toHaveCSS("opacity", "1");
    if (route === "/dashboard") await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08g/dashboard-1440.png", fullPage: true });
    if (route === `/subjects/${fixture.subjectId}`) {
      for (const tab of ["All Flashcards", "Progress", "Settings", "Topics"]) {
        await learnerPage.getByRole("tab", { name: tab }).click();
        await expect(learnerPage.locator("main [data-motion-reveal='true']").first()).toBeVisible();
      }
    }
    const main = learnerPage.locator("main[data-authenticated-motion]");
    await main.evaluate((element) => { element.scrollTop = element.scrollHeight; });
    await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await expect(learnerPage.getByRole("main", { name: "Application content" })).toBeVisible();
  }
});

test("@phase08g quiz surfaces and modal body reveal with reduced motion and mobile shell intact", async ({ learnerPage }) => {
  const fixture = await readFixture();
  const start = await learnerPage.request.post("/api/quiz/start", { data: { scope: "topic", subjectId: fixture.subjectId, topicId: fixture.topicId, type: "multiple-choice", reviewFilter: "all" } });
  expect(start.ok()).toBeTruthy();
  const session = await start.json() as { sessionId: string };
  await waitForLearnerRoute(learnerPage, `/review/quiz/${session.sessionId}`);
  await expect(learnerPage.locator('section[aria-label="Quiz progress"]')).toBeVisible();
  if (fixture.phase08eCompletedSessionId) {
    await waitForLearnerRoute(learnerPage, `/review/quiz/${fixture.phase08eCompletedSessionId}`);
    await expect(learnerPage.getByRole("heading", { name: /Your Quiz Results/ })).toBeVisible();
  }
  await learnerPage.emulateMedia({ reducedMotion: "reduce" });
  await waitForLearnerRoute(learnerPage, `/subjects/${fixture.subjectId}/topics/${fixture.topicId}`);
  await learnerPage.getByRole("button", { name: /Edit/ }).first().click();
  const dialog = learnerPage.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".abii-modal-content")).toBeVisible();
  await expect(dialog.locator(".abii-modal-content")).toHaveCSS("opacity", "1");
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await expect(learnerPage.locator("main[data-authenticated-motion]")).toBeVisible();
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08g/flashcard-editor-390.png", fullPage: true });
});

test("@phase08g photo crop modal reveals content in its own scroll body", async ({ learnerPage }) => {
  await waitForLearnerRoute(learnerPage, "/profile");
  const png = Buffer.from(await learnerPage.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 2;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#e97898";
    context.fillRect(0, 0, 2, 2);
    return canvas.toDataURL("image/png").split(",")[1];
  }), "base64");
  await learnerPage.locator("input[name='profilePhoto']").setInputFiles({ name: "synthetic-crop.png", mimeType: "image/png", buffer: png });
  const dialog = learnerPage.getByRole("dialog", { name: "Edit Profile Photo" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".abii-modal-content [data-motion-reveal='true']").first()).toHaveCSS("opacity", "1");
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase08g/profile-photo-crop-390.png", fullPage: true });
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
});
