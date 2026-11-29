import { mkdir } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

async function assertNoHorizontalOverflow(page: import("@playwright/test").Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

async function captureStablePage(page: import("@playwright/test").Page, path: string) {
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
  await page.evaluate(() => Promise.all(document.getAnimations().filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => undefined))));
  await page.screenshot({ path, fullPage: true });
}

test("@phase5 progress analytics, badge collection, and featured selection work responsively", async ({ learnerPage }) => {
  test.setTimeout(240_000);
  const fixture = await readFixture();
  const runtimeErrors: string[] = [];
  learnerPage.on("pageerror", error => runtimeErrors.push(error.message));
  learnerPage.on("console", message => { if (message.type() === "error") runtimeErrors.push(message.text()); });
  await mkdir("docs/ABII_V2/evidence", { recursive: true });

  for (const [width, height, label] of [[1440, 1100, "1440"], [390, 844, "390"], [320, 844, "320"]] as const) {
    await learnerPage.setViewportSize({ width, height });
    await waitForLearnerRoute(learnerPage, "/progress");
    await expect(learnerPage.getByRole("heading", { name: "Study Activity" })).toBeVisible();
    await expect(learnerPage.getByRole("heading", { name: "Overall Mastery" })).toBeVisible();
    await expect(learnerPage.getByRole("heading", { name: "Achievement Showcase" })).toBeVisible();
    await expect(learnerPage.locator("main canvas").first()).toBeVisible();
    if (width === 1440) {
      const stats = learnerPage.getByLabel("Learning statistics").locator("[data-learner-stat-card]");
      await expect(stats).toHaveCount(5);
      const widths = await stats.evaluateAll(cards => cards.map(card => card.getBoundingClientRect().width));
      const heights = await stats.evaluateAll(cards => cards.map(card => card.getBoundingClientRect().height));
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
      expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
      const headerTops = await stats.locator("[data-stat-header]").evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
      const valueTops = await stats.locator("[data-stat-value]").evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
      expect(Math.max(...headerTops) - Math.min(...headerTops)).toBeLessThanOrEqual(1);
      expect(Math.max(...valueTops) - Math.min(...valueTops)).toBeLessThanOrEqual(1);
      await learnerPage.setViewportSize({ width: 390, height: 844 });
      await expect(learnerPage.locator("main canvas").first()).toBeVisible();
      await learnerPage.setViewportSize({ width: 1440, height: 1100 });
      const pairHeights = await Promise.all([["Study Activity", "Overall Mastery"], ["Subject Performance", "Topic Mastery"], ["Needs More Practice", "Recent Study Sessions"]].map(async titles => {
        const bounds = await Promise.all(titles.map(title => learnerPage.getByRole("region", { name: title }).boundingBox()));
        expect(bounds[0]?.y).toBe(bounds[1]?.y);
        return bounds.map(box => box?.height ?? 0);
      }));
      for (const heights of pairHeights) expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
    }
    if (width === 1440) {
      const topicFilter = learnerPage.getByRole("combobox", { name: "Filter topics by subject" });
      await topicFilter.selectOption(fixture.subjectId);
      await expect(learnerPage.getByRole("link", { name: /Long Synthetic Topic Name/ })).toBeVisible();
      await expect(learnerPage.getByRole("link", { name: /Chemical Bonds/ })).toHaveCount(0);
      await topicFilter.selectOption("all");
    }
    const period = learnerPage.getByRole("group", { name: "Study activity period" });
    for (const days of [30, 90, 7]) {
      await period.getByRole("button", { name: `${days} days` }).click();
      await expect(period.getByRole("button", { name: `${days} days` })).toHaveAttribute("aria-pressed", "true");
      await expect(learnerPage.getByText(`Answer attempts · ${days} days`)).toBeVisible();
      await expect(learnerPage.getByText(`Completed sessions · ${days} days`)).toBeVisible();
    }
    await assertNoHorizontalOverflow(learnerPage, width);
    if (width === 1440 || width === 390) await captureStablePage(learnerPage, `docs/ABII_V2/evidence/phase05-progress-${label}.png`);
  }

  await learnerPage.setViewportSize({ width: 1440, height: 1100 });
  await waitForLearnerRoute(learnerPage, "/badges");
  await expect(learnerPage.getByRole("heading", { name: "Achievement Badges" })).toBeVisible();
  await expect(learnerPage.getByText("Showing 18 of 18 badges")).toBeVisible();
  await expect(learnerPage.locator("main canvas")).toHaveCount(1);
  await learnerPage.getByRole("button", { name: /Locked\s*15/ }).click();
  await expect(learnerPage.getByText("Showing 15 of 18 badges")).toBeVisible();
  await learnerPage.getByRole("button", { name: /Unlocked\s*3/ }).click();
  await expect(learnerPage.getByText("Showing 3 of 18 badges")).toBeVisible();
  await learnerPage.getByRole("button", { name: /All\s*18/ }).click();
  await expect(learnerPage.getByText("Showing 18 of 18 badges")).toBeVisible();
  await learnerPage.getByRole("button", { name: /Card Creator, locked/ }).click();
  const lockedDialog = learnerPage.getByRole("dialog", { name: "Card Creator" });
  await expect(lockedDialog.getByRole("heading", { name: "How to Unlock" })).toBeVisible();
  await expect(lockedDialog.getByRole("heading", { name: "Your Progress" })).toBeVisible();
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase05-badge-details-locked.png" });
  await lockedDialog.getByRole("button", { name: "Close" }).click();
  await learnerPage.getByRole("button", { name: /Hello, Abii!, unlocked/ }).click();
  const unlockedDialog = learnerPage.getByRole("dialog", { name: "Hello, Abii!" });
  await expect(unlockedDialog.getByRole("heading", { name: "How You Earned It" })).toBeVisible();
  await expect(unlockedDialog.getByText(/Permanently added to your collection/)).toBeVisible();
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase05-badge-details-unlocked.png" });
  await unlockedDialog.getByRole("button", { name: "Close" }).click();

  for (const [width, label] of [[1440, "1440"], [390, "390"]] as const) {
    await learnerPage.setViewportSize({ width, height: 960 });
    await assertNoHorizontalOverflow(learnerPage, width);
    const collection = learnerPage.locator('section[aria-labelledby="collection-progress-title"]');
    const rarity = learnerPage.locator('section[aria-label="Badge rarity overview"]');
    const rarityCards = rarity.locator("[data-rarity-card]");
    await expect(rarityCards).toHaveCount(4);
    const rarityBounds = await rarityCards.evaluateAll(cards => cards.map(card => card.getBoundingClientRect()));
    expect(Math.max(...rarityBounds.map(card => card.width)) - Math.min(...rarityBounds.map(card => card.width))).toBeLessThanOrEqual(1);
    expect(Math.max(...rarityBounds.map(card => card.height)) - Math.min(...rarityBounds.map(card => card.height))).toBeLessThanOrEqual(1);
    if (width === 1440) {
      const [collectionBounds, rarityBounds] = await Promise.all([collection.boundingBox(), rarity.boundingBox()]);
      expect(collectionBounds).not.toBeNull();
      expect(rarityBounds).not.toBeNull();
      expect(Math.abs(collectionBounds!.y - rarityBounds!.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(collectionBounds!.height - rarityBounds!.height)).toBeLessThanOrEqual(1);
    } else {
      const positions = rarityBounds.map(card => ({ x: card.x, y: card.y }));
      expect(new Set(positions.map(position => Math.round(position.x))).size).toBe(2);
      expect(new Set(positions.map(position => Math.round(position.y))).size).toBe(2);
    }
    await captureStablePage(learnerPage, `docs/ABII_V2/evidence/phase05-badges-${label}.png`);
  }
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await waitForLearnerRoute(learnerPage, "/progress");
  const progressShowcase = learnerPage.locator("section[aria-labelledby='progress-featured-title']");
  await expect(learnerPage.getByRole("heading", { name: "Achievement Showcase" })).toBeVisible();
  await expect(learnerPage.locator("main canvas").first()).toBeVisible();
  await expect(progressShowcase.getByRole("button", { name: "Customize" })).toBeVisible();
  await learnerPage.waitForTimeout(500);
  await progressShowcase.getByRole("button", { name: "Customize" }).click();
  await expect(progressShowcase).toHaveAttribute("data-selection-open", "true");
  const selection = learnerPage.getByRole("dialog", { name: "Choose Your Badges" });
  await expect(selection).toBeVisible();
  await expect(selection.locator("[aria-label='Progress badge preview']")).toBeVisible();
  const selectedBefore = await selection.locator('[role="checkbox"][aria-checked="true"]').count();
  await expect(selection.getByText(`${selectedBefore} / 3 selected`)).toBeVisible();
  await selection.locator('[role="checkbox"][aria-checked="true"]').first().click();
  await expect(selection.getByText(`${selectedBefore - 1} / 3 selected`)).toBeVisible();
  await selection.locator('[role="checkbox"][aria-checked="false"]').first().click();
  await expect(selection.getByText(`${selectedBefore} / 3 selected`)).toBeVisible();
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase05-featured-selection-390.png" });
  await selection.getByRole("button", { name: "Cancel" }).click();
  await expect(selection).toHaveCount(0);
  await expect(progressShowcase.locator(".grid.grid-cols-3 > *")).toHaveCount(3);

  await progressShowcase.getByRole("button", { name: "Customize" }).click();
  const saveSelection = learnerPage.getByRole("dialog", { name: "Choose Your Badges" });
  await saveSelection.locator('[role="checkbox"][aria-checked="true"]').first().click();
  await expect(saveSelection.getByText("2 / 3 selected")).toBeVisible();
  const savedResponse = learnerPage.waitForResponse(response => response.url().includes("/api/badges/featured") && response.request().method() === "PATCH");
  await saveSelection.getByRole("button", { name: "Save Changes" }).click();
  const savedPayload = await (await savedResponse).json() as { badgeIds?: string[] };
  expect(savedPayload.badgeIds).toHaveLength(2);
  await expect(learnerPage.getByText("Badges Updated")).toBeVisible();
  await expect(progressShowcase.locator("button[aria-haspopup='dialog']")).toHaveCount(2);
  await learnerPage.goto("/dashboard", { waitUntil: "domcontentloaded" });
  const dashboardShowcase = learnerPage.locator("section[aria-labelledby='dashboard-featured-title']");
  await expect(dashboardShowcase.getByRole("button", { name: "Customize" })).toBeVisible();
  await expect(dashboardShowcase.locator("button[aria-haspopup='dialog']")).toHaveCount(3);

  expect(runtimeErrors.filter(error => /echarts|graphic|series/i.test(error))).toEqual([]);
  expect(runtimeErrors).toEqual([]);
});

test("@phase5 new learners see genuine empty analytics and zero-unlocked badge states", async ({ learnerPage }) => {
  const fixture = await readFixture();
  await learnerPage.context().clearCookies();
  await learnerPage.context().addCookies([{ name: "abii_session", value: fixture.emptyToken, url: fixture.baseURL, httpOnly: true, sameSite: "Strict" }]);
  await learnerPage.setViewportSize({ width: 390, height: 844 });
  await waitForLearnerRoute(learnerPage, "/progress");
  await expect(learnerPage.getByText("No mastery requirements yet")).toBeVisible();
  await expect(learnerPage.getByText("No completed sessions yet")).toBeVisible();
  await expect(learnerPage.getByText("Answer attempts · 7 days")).toBeVisible();
  await expect(learnerPage.getByText("Completed sessions · 7 days")).toBeVisible();
  await expect(learnerPage.getByRole("img", { name: "Answer attempts and completed sessions for the last 7 days" })).toBeVisible();
  await learnerPage.screenshot({ path: "docs/ABII_V2/evidence/phase05-progress-empty.png", fullPage: true });
  await waitForLearnerRoute(learnerPage, "/badges");
  await expect(learnerPage.getByText("0 of 18 badges")).toBeVisible();
  await expect(learnerPage.getByText("18 achievements remain in your collection.")).toBeVisible();
});
