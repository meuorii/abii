import { mkdir, writeFile } from "node:fs/promises";
import { expect, readFixture, test, waitForLearnerRoute } from "./fixtures/app";

test("learner hero records representative geometry and renders editorial copy", async ({ learnerPage }) => {
  test.setTimeout(180_000);
  const measurements: Record<string, unknown> = {};
  await mkdir("docs/ABII_V2/evidence/phase08d", { recursive: true });
  for (const width of [390, 1440]) {
    await learnerPage.setViewportSize({ width, height: 900 });
    for (const route of ["/dashboard", "/subjects", "/review"]) {
      await waitForLearnerRoute(learnerPage, route);
      await learnerPage.evaluate(async () => Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => undefined))));
      const hero = learnerPage.locator(".abii-page-hero");
      measurements[`${route}-${width}`] = await hero.evaluate(element => {
        const rect = (e: Element) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
        const mascot = element.querySelector(".abii-page-hero__mascot")!;
        const image = mascot.querySelector("img")!;
        return { hero: rect(element), mascot: rect(mascot), image: rect(image), objectFit: getComputedStyle(image).objectFit, objectPosition: getComputedStyle(image).objectPosition };
      });
      await hero.screenshot({ path: `docs/ABII_V2/evidence/phase08d/${process.env.ABII_HERO_BASELINE ? "before" : "after"}-${route.slice(1)}-${width}.png` });
    }
  }
  await writeFile(`docs/ABII_V2/evidence/phase08d/${process.env.ABII_HERO_BASELINE ? "baseline" : "after"}.json`, JSON.stringify(measurements, null, 2));
  await waitForLearnerRoute(learnerPage, "/subjects");
  const hero = learnerPage.locator(".abii-page-hero");
  await expect(hero.locator(".abii-page-hero__eyebrow")).toHaveText("Your study library");
  await expect(hero.locator(".abii-page-hero__eyebrow p")).toHaveCSS("color", "rgb(248, 118, 156)");
  await expect(hero.locator(".abii-hero-emphasis")).toHaveText("progress.");
  await expect(hero.locator(".abii-hero-emphasis")).toHaveCSS("color", "rgb(248, 118, 156)");
  await expect(hero.locator(".abii-page-hero__description")).toHaveText("Organize your subjects and topics in one place.");
});

test("learner routes render one pink eyebrow and inline heading accent", async ({ learnerPage }) => {
  test.setTimeout(600_000);
  const fixture = await readFixture();
  const routes = [
    ["dashboard", "/dashboard"], ["subjects", "/subjects"],
    ["subject-folder", `/subjects/folders/${fixture.subjectFolderId}`],
    ["subject", `/subjects/${fixture.subjectId}`],
    ["topic-folder", `/subjects/${fixture.subjectId}/folders/${fixture.folderId}`],
    ["topic", `/subjects/${fixture.subjectId}/topics/${fixture.topicId}`],
    ["review", "/review"], ["review-setup", "/review/setup"],
    ["progress", "/progress"], ["badges", "/badges"], ["profile", "/profile"],
    ["settings", "/settings"], ["notifications", "/notifications"],
  ] as const;
  for (const width of [320, 390, 768, 1024, 1440]) {
    await learnerPage.setViewportSize({ width, height: 900 });
    for (const [name, route] of routes) {
      await waitForLearnerRoute(learnerPage, route);
      const hero = learnerPage.locator(".abii-page-hero");
      await expect(hero.locator("h1")).toHaveCount(1);
      await expect(hero.locator(".abii-page-hero__eyebrow")).not.toBeEmpty();
      await expect(hero.locator(".abii-page-hero__eyebrow p")).toHaveCSS("color", "rgb(248, 118, 156)");
      await expect(hero.locator("h1 .abii-hero-emphasis")).toHaveCount(1);
      await expect(hero.locator("h1 .abii-hero-emphasis")).toHaveCSS("color", "rgb(248, 118, 156)");
      await expect(hero.locator(".abii-page-hero__description")).not.toBeEmpty();
      await expect(hero.locator("button, a, input, svg")).toHaveCount(0);
      const dimensions = await hero.evaluate(element => ({ client: element.clientWidth, scroll: element.scrollWidth }));
      expect(dimensions.scroll, `${route} at ${width}`).toBeLessThanOrEqual(dimensions.client + 1);
      if (width === 390 || width === 1440) {
        await learnerPage.evaluate(async () => Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => undefined))));
        await hero.screenshot({ path: `docs/ABII_V2/evidence/phase08d/${name}-${width}.png` });
      }
    }
  }
});
