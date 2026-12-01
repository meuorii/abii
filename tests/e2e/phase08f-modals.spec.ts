import { mkdir, readFile, writeFile } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

test("premium learner modal is isolated from the flashcard editor", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  const fixture = await readFixture();
  const measurements: Record<string, unknown> = {};
  await mkdir("docs/ABII_V2/evidence/phase08f", { recursive: true });
  for (const width of [390, 1440]) {
    await learnerPage.setViewportSize({ width, height: 900 });
    await waitForLearnerRoute(learnerPage, "/subjects");
    await learnerPage.getByRole("button", { name: "New Subject" }).click();
    const form = learnerPage.getByRole("dialog", { name: "Create a Subject" });
    await expect(form).toBeVisible();
    await form.evaluate(async (element) => Promise.all(element.getAnimations({ subtree: true }).filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => undefined))));
    measurements[`subject-${width}`] = await form.evaluate(async (element) => {
      const header = element.querySelector("header")!; const close = element.querySelector<HTMLButtonElement>('[aria-label="Close dialog"]')!;
      const rect = (node: Element) => { const r = node.getBoundingClientRect(); return { width: r.width, height: r.height }; };
      const image = header.querySelector("img")!;
      await image.decode();
      const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true })!; context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let top = canvas.height, bottom = 0;
      for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) if (pixels[(y * canvas.width + x) * 4 + 3] > 128) { top = Math.min(top, y); bottom = Math.max(bottom, y + 1); }
      const box = image.getBoundingClientRect(), headerBox = header.getBoundingClientRect();
      const scale = Math.min(box.width / canvas.width, box.height / canvas.height);
      const renderedBottom = box.bottom - (canvas.height - bottom) * scale;
      return { header: rect(header), close: rect(close), closeStyle: getComputedStyle(close).backgroundColor, mascotVisibleHeight: (bottom - top) * scale, mascotBottomGap: headerBox.bottom - renderedBottom };

    });
    await form.screenshot({ path: `docs/ABII_V2/evidence/phase08f/${process.env.ABII_MODAL_BASELINE ? "before" : "after"}-subject-${width}.png` });
    await form.getByRole("button", { name: "Close dialog" }).click();
    await waitForLearnerRoute(learnerPage, `/subjects/${fixture.subjectId}/topics/${fixture.topicId}`);
    await learnerPage.getByRole("button", { name: "Add Flashcard" }).click();
    const editor = learnerPage.getByRole("dialog", { name: "Create a Flashcard" });
    await expect(editor).toBeVisible();
    await editor.evaluate(async (element) => Promise.all(element.getAnimations({ subtree: true }).filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => undefined))));
    measurements[`editor-${width}`] = await editor.evaluate((element) => {
      const header = element.querySelector("header")!; const close = element.querySelector<HTMLButtonElement>('[aria-label="Close dialog"]')!;
      const rect = (node: Element) => { const r = node.getBoundingClientRect(); return { width: r.width, height: r.height }; };
      return { header: rect(header), close: rect(close), closeStyle: getComputedStyle(close).backgroundColor };
    });
    await editor.screenshot({ path: `docs/ABII_V2/evidence/phase08f/${process.env.ABII_MODAL_BASELINE ? "before" : "after"}-editor-${width}.png` });
    await editor.getByRole("button", { name: "Close dialog" }).click();
  }
  await writeFile(`docs/ABII_V2/evidence/phase08f/${process.env.ABII_MODAL_BASELINE ? "baseline" : "after"}.json`, JSON.stringify(measurements, null, 2));
  const subject = measurements["subject-1440"] as { header: { height: number }; close: { width: number } };
  expect(subject.header.height).toBeGreaterThanOrEqual(180);
  expect(subject.close.width).toBeGreaterThanOrEqual(44);
  const baseline = JSON.parse(await readFile("docs/ABII_V2/evidence/phase08f/baseline.json", "utf8")) as Record<string, { header: { height: number }; close: { width: number }; closeStyle: string }>;
  for (const width of [390, 1440]) {
    const editor = measurements[`editor-${width}`] as { header: { height: number }; close: { width: number }; closeStyle: string };
    expect(Math.abs(editor.header.height - baseline[`editor-${width}`].header.height)).toBeLessThanOrEqual(1);
    expect(Math.abs(editor.close.width - baseline[`editor-${width}`].close.width)).toBeLessThanOrEqual(1);
    expect(editor.closeStyle).toBe(baseline[`editor-${width}`].closeStyle);
  }
});

test("flashcard reader shows the full answer and leaves the editor separate", async ({ learnerPage }) => {
  const fixture = await readFixture();
  await waitForLearnerRoute(learnerPage, `/subjects/${fixture.subjectId}/topics/${fixture.topicId}`);
  await learnerPage.getByRole("button", { name: "View What is the basic unit of life?" }).click();
  const dialog = learnerPage.getByRole("dialog", { name: "Flashcard Details" });
  await expect(dialog.getByText("The cell.")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).toBeHidden();
});

test("locked badge keeps its real requirements and full-width progress", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  await learnerPage.setViewportSize({ width: 1440, height: 900 });
  await waitForLearnerRoute(learnerPage, "/badges");
  await learnerPage.getByRole("button", { name: /Quiz Rookie, locked/ }).click();
  const dialog = learnerPage.getByRole("dialog", { name: "Quiz Rookie" });
  await expect(dialog.getByRole("heading", { name: "How to Unlock" })).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "Your Progress" })).toBeVisible();
  await dialog.locator("header img").evaluate(async (image) => (image as HTMLImageElement).decode());
  await dialog.evaluate(async (element) => Promise.all(element.getAnimations({ subtree: true }).filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => undefined))));
  await dialog.screenshot({ path: "docs/ABII_V2/evidence/phase08f/badge-locked-desktop.png" });
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).toBeHidden();
});

test("move dialogs preserve current location and disable unchanged destinations", async ({ learnerPage }) => {
  test.setTimeout(120_000);
  const fixture = await readFixture();
  await learnerPage.setViewportSize({ width: 1440, height: 900 });
  await waitForLearnerRoute(learnerPage, `/subjects/folders/${fixture.subjectFolderId}`);
  await learnerPage.getByRole("button", { name: "Move Subject" }).first().click();
  const subject = learnerPage.getByRole("dialog", { name: "Move Subject" });
  await expect(subject.locator("span.text-sm").filter({ hasText: /^Biology$/ })).toBeVisible();
  await expect(subject.getByRole("button", { name: "Move Subject" })).toBeDisabled();
  await subject.locator("#move-subject-destination").selectOption("");
  await expect(subject.getByRole("button", { name: "Move Subject" })).toBeEnabled();
  await subject.screenshot({ path: "docs/ABII_V2/evidence/phase08f/move-subject-desktop.png" });
  await subject.getByRole("button", { name: "Cancel" }).click();
  await waitForLearnerRoute(learnerPage, `/subjects/${fixture.subjectId}/folders/${fixture.folderId}`);
  await learnerPage.getByRole("button", { name: "Move Long Synthetic Topic Name for Hero Wrapping Checks" }).click();
  const topic = learnerPage.getByRole("dialog", { name: "Move Topic" });
  await expect(topic.locator("span.text-sm").filter({ hasText: /^Cellular Biology$/ })).toBeVisible();
  await expect(topic.getByRole("button", { name: "Move Topic" })).toBeDisabled();
  await topic.locator("#move-folder").selectOption("");
  await expect(topic.getByRole("button", { name: "Move Topic" })).toBeEnabled();
  await topic.screenshot({ path: "docs/ABII_V2/evidence/phase08f/move-topic-desktop.png" });
});

