import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

async function finishMotion(page: import("@playwright/test").Page) {
  await page.evaluate(() => Promise.all(document.getAnimations().filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => undefined))));
}

async function assertNoHorizontalOverflow(page: import("@playwright/test").Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

async function saveScreenshot(page: import("@playwright/test").Page, name: string, fullPage = true) {
  await finishMotion(page);
  await page.screenshot({ path: `docs/ABII_V2/evidence/${name}`, fullPage });
}

async function revealEvidenceSections(page: import("@playwright/test").Page, selectors: string[]) {
  for (const selector of selectors) {
    await page.locator(selector).scrollIntoViewIfNeeded();
    await finishMotion(page);
  }
  await page.evaluate(() => { const main = document.querySelector("main[data-authenticated-motion]"); if (main) main.scrollTop = 0; });
  await finishMotion(page);
}

test("@phase6 Settings groups preferences, sound, privacy, notifications, and confirmations responsively", async ({ learnerPage }) => {
  test.setTimeout(90_000);
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  const pageErrors: string[] = [];
  learnerPage.on("pageerror", error => pageErrors.push(error.message));
  learnerPage.on("console", message => { if (message.type() === "error") pageErrors.push(message.text()); });
  await learnerPage.setViewportSize({ width: 1440, height: 1050 });
  await waitForLearnerRoute(learnerPage, "/settings");
  await expect(learnerPage.getByRole("heading", { name: "Study Preferences" })).toBeVisible();
  await expect(learnerPage.getByRole("heading", { name: "Quiz Sound Effects" })).toBeVisible();
  await expect(learnerPage.getByRole("heading", { name: "Data & Privacy" })).toBeVisible();
  await expect(learnerPage.getByRole("heading", { name: "Notification Preferences" })).toBeVisible();
  await expect(learnerPage.getByRole("heading", { name: "Danger Zone" })).toBeVisible();
  await finishMotion(learnerPage);

  const studyPanel = learnerPage.getByTestId("study-preferences-panel");
  const rightStack = learnerPage.getByTestId("settings-right-stack");
  await expect.poll(async () => {
    await finishMotion(learnerPage);
    const [studyBounds, stackBounds] = await Promise.all([studyPanel.boundingBox(), rightStack.boundingBox()]);
    expect(studyBounds).not.toBeNull();
    expect(stackBounds).not.toBeNull();
    return Math.abs(studyBounds!.y - stackBounds!.y);
  }).toBeLessThanOrEqual(2);
  await expect.poll(async () => {
    const [studyBounds, stackBounds] = await Promise.all([studyPanel.boundingBox(), rightStack.boundingBox()]);
    expect(studyBounds).not.toBeNull();
    expect(stackBounds).not.toBeNull();
    return Math.abs(studyBounds!.height - stackBounds!.height);
  }).toBeLessThanOrEqual(2);

  const groups = learnerPage.locator("[data-notification-group]");
  await expect(groups).toHaveCount(2);
  await expect(groups.nth(0).getByRole("switch")).toHaveCount(5);
  await expect(groups.nth(1).getByRole("switch")).toHaveCount(5);
  const securitySwitch = groups.nth(1).getByRole("switch", { name: "Account & Security" });
  await expect(securitySwitch).toBeDisabled();
  await expect(securitySwitch).toHaveAttribute("aria-checked", "true");

  for (const width of [320, 390, 768, 1024, 1440]) {
    await learnerPage.setViewportSize({ width, height: 1000 });
    await assertNoHorizontalOverflow(learnerPage, width);
  }
  await learnerPage.setViewportSize({ width: 1440, height: 2200 });
  await revealEvidenceSections(learnerPage, ['[data-testid="notification-preferences"]', 'text="Danger Zone"']);
  await saveScreenshot(learnerPage, "phase06-settings-1440.png");
  await learnerPage.setViewportSize({ width: 390, height: 3000 });
  await revealEvidenceSections(learnerPage, ['[data-testid="notification-preferences"]', 'text="Danger Zone"']);
  await assertNoHorizontalOverflow(learnerPage, 390);
  await saveScreenshot(learnerPage, "phase06-settings-390.png");
  await learnerPage.setViewportSize({ width: 390, height: 844 });

  await learnerPage.getByLabel("Target number of subjects").fill("7");
  await learnerPage.getByLabel("Default landing page").selectOption("/review");
  await learnerPage.getByRole("button", { name: /List View/ }).click();
  await expect(learnerPage.getByRole("button", { name: /List View/ })).toHaveAttribute("aria-pressed", "true");
  await learnerPage.getByLabel("Study timezone").fill("Asia/Manila");
  await learnerPage.getByRole("button", { name: "Save Preferences" }).click();
  await expect(learnerPage.getByRole("status").filter({ hasText: "Preferences saved" })).toBeVisible();
  await learnerPage.reload();
  await expect(learnerPage.getByLabel("Target number of subjects")).toHaveValue("7");
  await expect(learnerPage.getByLabel("Default landing page")).toHaveValue("/review");
  await expect(learnerPage.getByLabel("Study timezone")).toHaveValue("Asia/Manila");
  await expect(learnerPage.getByRole("button", { name: /List View/ })).toHaveAttribute("aria-pressed", "true");

  const soundToggle = learnerPage.getByRole("switch", { name: /Quiz Sound Effects/ });
  const soundBefore = await soundToggle.getAttribute("aria-checked");
  await soundToggle.click();
  await expect(soundToggle).toHaveAttribute("aria-checked", soundBefore === "true" ? "false" : "true");
  const volume = learnerPage.getByLabel("Volume");
  await volume.evaluate((element) => {
    const input = element as HTMLInputElement;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, "63");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(learnerPage.getByText("63%", { exact: true })).toBeVisible();
  for (const label of ["Preview Correct", "Preview Incorrect", "Preview Complete"]) {
    const preview = learnerPage.getByRole("button", { name: label });
    await expect(preview).toBeVisible();
    await preview.click();
  }

  const downloadPromise = learnerPage.waitForEvent("download");
  await learnerPage.getByRole("button", { name: "Export", exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.json$/);

  const dailyReminder = learnerPage.getByRole("switch", { name: "Daily Study Reminder" });
  await dailyReminder.click();
  const dailyTime = learnerPage.getByLabel("Preferred study time");
  await expect(dailyTime).toBeVisible();
  await expect(learnerPage.getByRole("button", { name: "Save Notification Preferences" })).toBeDisabled();
  await dailyTime.fill("09:30");
  const dueReminder = learnerPage.getByRole("switch", { name: "Flashcards Due for Review" });
  await dueReminder.click();
  await learnerPage.getByRole("button", { name: "Save Notification Preferences" }).click();
  await expect(learnerPage.getByRole("status").filter({ hasText: "Notification preferences saved" })).toBeVisible();
  await learnerPage.reload();
  await expect(learnerPage.getByRole("switch", { name: "Daily Study Reminder" })).toHaveAttribute("aria-checked", "true");
  await expect(learnerPage.getByLabel("Preferred study time")).toHaveValue("09:30");
  await expect(learnerPage.getByRole("switch", { name: "Flashcards Due for Review" })).toHaveAttribute("aria-checked", "false");

  await learnerPage.getByRole("button", { name: "Learn More" }).click();
  const privacyDialog = learnerPage.getByRole("dialog", { name: "Your data, your choice" });
  for (const title of ["Export Data", "Clear History", "Delete Materials", "Delete Account"]) await expect(privacyDialog.getByRole("heading", { name: title })).toBeVisible();
  const closePrivacy = privacyDialog.getByRole("button", { name: "Close", exact: true });
  await closePrivacy.click();
  await expect(learnerPage.getByRole("button", { name: "Learn More" })).toBeFocused();

  await learnerPage.getByRole("button", { name: "Clear History" }).click();
  const historyDialog = learnerPage.getByRole("alertdialog", { name: "Clear Study History?" });
  await expect(historyDialog).toContainText("verified permanent badge awards will remain");
  await historyDialog.getByRole("button", { name: "Cancel" }).click();
  await learnerPage.getByRole("main").getByRole("button", { name: "Delete Materials" }).click();
  await expect(learnerPage.getByRole("alertdialog", { name: "Delete Study Materials?" })).toContainText("Your account, preferences, and verified permanent badge awards will remain");
  await learnerPage.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
  expect(pageErrors).toEqual([]);
});

test("@phase6 Profile consolidates identity, protects account actions, and supports responsive photo editing", async ({ learnerPage }) => {
  test.setTimeout(90_000);
  await mkdir("docs/ABII_V2/evidence", { recursive: true });
  const fixture = await readFixture();
  const profilePng = Buffer.from(await learnerPage.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 2;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#e97898";
    context.fillRect(0, 0, 2, 2);
    return canvas.toDataURL("image/png").split(",")[1];
  }), "base64");
  const pageErrors: string[] = [];
  learnerPage.on("pageerror", error => pageErrors.push(error.message));
  learnerPage.on("console", message => { if (message.type() === "error") pageErrors.push(message.text()); });
  await learnerPage.context().clearCookies();
  await learnerPage.context().addCookies([{ name: "abii_session", value: fixture.profileToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);
  await learnerPage.route("https://images.example.invalid/**", route => route.fulfill({ status: 200, contentType: "image/png", body: profilePng }));
  let profilePhotoPatchCount = 0;
  let profilePhotoDeleteCount = 0;
  await learnerPage.route("**/api/account/profile-picture", async route => {
    const method = route.request().method();
    if (method === "PATCH") {
      profilePhotoPatchCount++;
      const body = route.request().postDataJSON() as { image?: string };
      expect(body.image).toMatch(/^data:image\/jpeg;base64,/);
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ message: "Profile photo updated.", profileImage: "https://images.example.invalid/phase06-updated-avatar.png" }) });
    } else if (method === "DELETE") {
      profilePhotoDeleteCount++;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ message: "Profile photo removed." }) });
    } else await route.continue();
  });

  await learnerPage.setViewportSize({ width: 1440, height: 1050 });
  await waitForLearnerRoute(learnerPage, "/profile");
  await expect(learnerPage.getByRole("heading", { name: "Account Overview" })).toBeVisible();
  await expect(learnerPage.getByTestId("account-overview").getByRole("img", { name: /profile photo/ })).toHaveCount(1);
  await expect(learnerPage.getByText("Email verified")).toBeVisible();
  await expect(learnerPage.getByText(/Member since/)).toBeVisible();
  await expect(learnerPage.getByLabel("Email address — read only")).toHaveAttribute("readonly", "");
  await finishMotion(learnerPage);
  const personal = learnerPage.getByTestId("personal-information");
  const security = learnerPage.getByTestId("password-security");
  await expect.poll(async () => {
    await finishMotion(learnerPage);
    const [personalBounds, securityBounds] = await Promise.all([personal.boundingBox(), security.boundingBox()]);
    expect(personalBounds).not.toBeNull();
    expect(securityBounds).not.toBeNull();
    return Math.abs(personalBounds!.y - securityBounds!.y);
  }).toBeLessThanOrEqual(1);
  await expect.poll(async () => {
    const [personalBounds, securityBounds] = await Promise.all([personal.boundingBox(), security.boundingBox()]);
    expect(personalBounds).not.toBeNull();
    expect(securityBounds).not.toBeNull();
    return Math.abs(personalBounds!.height - securityBounds!.height);
  }).toBeLessThanOrEqual(1);

  for (const width of [320, 390, 768, 1024, 1440]) {
    await learnerPage.setViewportSize({ width, height: 1000 });
    await assertNoHorizontalOverflow(learnerPage, width);
  }
  await learnerPage.setViewportSize({ width: 1440, height: 1800 });
  await revealEvidenceSections(learnerPage, ['[data-testid="personal-information"]', '[data-testid="password-security"]', "#danger-zone-heading"]);
  await saveScreenshot(learnerPage, "phase06-profile-1440.png");
  await learnerPage.setViewportSize({ width: 390, height: 2400 });
  await revealEvidenceSections(learnerPage, ['[data-testid="personal-information"]', '[data-testid="password-security"]', "#danger-zone-heading"]);
  await assertNoHorizontalOverflow(learnerPage, 390);
  await saveScreenshot(learnerPage, "phase06-profile-390.png");
  await learnerPage.setViewportSize({ width: 390, height: 844 });

  await learnerPage.evaluate(() => { (window as Window & { phase06NameUpdated?: string }).phase06NameUpdated = ""; window.addEventListener("abii-profile-name-updated", event => { (window as Window & { phase06NameUpdated?: string }).phase06NameUpdated = (event as CustomEvent<{ name: string }>).detail.name; }, { once: true }); });
  await learnerPage.getByLabel("Full name").fill("Phase Six Learner");
  await learnerPage.getByRole("button", { name: "Save Name" }).click();
  await expect(learnerPage.getByTestId("account-overview")).toContainText("Phase Six Learner");
  await expect.poll(() => learnerPage.evaluate(() => (window as Window & { phase06NameUpdated?: string }).phase06NameUpdated)).toBe("Phase Six Learner");

  await learnerPage.setViewportSize({ width: 1440, height: 1050 });
  const inputFile = { name: "synthetic-crop.png", mimeType: "image/png", buffer: profilePng };
  await learnerPage.locator("input[name='profilePhoto']").setInputFiles(inputFile);
  let editor = learnerPage.getByRole("dialog", { name: "Edit Profile Photo" });
  await expect(editor).toBeVisible();
  await expect(editor.getByRole("img", { name: "Circular profile photo preview" })).toBeVisible();
  const cropWorkspace = learnerPage.getByTestId("profile-photo-editor");
  const cropChildren = cropWorkspace.locator(":scope > *");
  const desktopCropBounds = await cropChildren.evaluateAll(elements => elements.map(element => element.getBoundingClientRect()));
  expect(desktopCropBounds).toHaveLength(2);
  expect(desktopCropBounds[0].width / desktopCropBounds[1].width).toBeGreaterThan(1.25);
  await saveScreenshot(learnerPage, "phase06-photo-editor-desktop.png", false);
  await editor.getByRole("button", { name: "Save Photo" }).click();
  await expect(editor).toBeHidden();
  await expect.poll(() => profilePhotoPatchCount).toBe(1);

  await learnerPage.getByRole("button", { name: "Remove Photo" }).click();
  let removeDialog = learnerPage.getByRole("alertdialog", { name: "Remove Profile Photo?" });
  await expect(removeDialog).toContainText("Your initials will appear in place of the profile photo");
  await removeDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(learnerPage.getByTestId("account-overview").getByRole("button", { name: "Remove Photo" })).toBeVisible();

  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await learnerPage.locator("input[name='profilePhoto']").setInputFiles(inputFile);
  editor = learnerPage.getByRole("dialog", { name: "Edit Profile Photo" });
  await expect(editor).toBeVisible();
  await saveScreenshot(learnerPage, "phase06-photo-editor-mobile.png", false);
  await editor.getByRole("button", { name: "Cancel" }).click();
  await expect(editor).toBeHidden();

  await learnerPage.getByRole("button", { name: "Remove Photo" }).click();
  removeDialog = learnerPage.getByRole("alertdialog", { name: "Remove Profile Photo?" });
  await removeDialog.getByRole("button", { name: "Remove Photo" }).click();
  await expect(removeDialog).toBeHidden();
  await expect.poll(() => profilePhotoDeleteCount).toBe(1);
  await expect(learnerPage.getByTestId("account-overview").getByRole("img", { name: /profile photo/ })).toHaveCount(0);

  await learnerPage.getByRole("button", { name: "Delete Account" }).click();
  const deleteDialog = learnerPage.getByRole("alertdialog", { name: "Delete your account?" });
  const deleteConfirm = deleteDialog.getByRole("button", { name: "Delete Account" });
  await expect(deleteConfirm).toBeDisabled();
  await learnerPage.setViewportSize({ width: 1440, height: 1050 });
  await saveScreenshot(learnerPage, "phase06-delete-account-confirmation.png", false);
  await deleteDialog.getByLabel("Type DELETE to confirm").fill("DELETE ");
  await expect(deleteConfirm).toBeDisabled();
  await deleteDialog.getByLabel("Type DELETE to confirm").fill("DELETE");
  await expect(deleteConfirm).toBeEnabled();
  await learnerPage.keyboard.press("Escape");
  await expect(deleteDialog).toBeHidden();
  expect(pageErrors).toEqual([]);
});
