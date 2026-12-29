import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { dashboardHeroHeightClass, framedHeroArtStyle, framedHeroLayout, getLearnerHeroMascotFrame, hasFramedHeroArtwork, mobileMascotMeasurements } from "../components/ui/learner-hero-layout";

const source = (path: string) => readFile(path, "utf8");
const skeletons = [
  "components/ui/main-page-skeletons.tsx",
  "components/review/review-skeletons.tsx",
  "components/subjects/workspace-skeleton.tsx",
];

test("hero geometry is directly callable in a server-compatible module", () => {
  assert.deepEqual(getLearnerHeroMascotFrame("/dashboard-hero/my-subjects.png"), {
    width: 1122, height: 1268, aspectRatio: "926 / 1184", fit: "cover",
    imageStyle: {
      width: "121.16630669546436%", height: "107.09459459459461%",
      left: "-14.038876889848812%", top: "-7.094594594594595%",
    },
  });
  assert.equal(getLearnerHeroMascotFrame("/dashboard-hero/dashboard.png").fit, "contain");
  assert.equal(getLearnerHeroMascotFrame("/dashboard-hero/admin/admin-overview.png").aspectRatio, "1242 / 1229");
  assert.deepEqual(getLearnerHeroMascotFrame("unknown"), {
    width: 1, height: 1, aspectRatio: "1 / 1", fit: "cover",
    imageStyle: { width: "100%", height: "100%", left: "0%", top: "0%" },
  });
  assert.equal(dashboardHeroHeightClass, "min-h-[180px] md:min-h-[240px] xl:min-h-[280px]");
});

test("heroes and server skeletons import the same neutral geometry", async () => {
  const [layout, hero, ...loading] = await Promise.all([
    source("components/ui/learner-hero-layout.ts"),
    source("components/ui/abii-page-hero.tsx"),
    ...skeletons.map(source),
  ]);
  assert.doesNotMatch(layout, /^["']use (?:client|server)["']/m);
  assert.doesNotMatch(layout, /from .*abii-page-hero|from .*motion\//);
  assert.equal((layout.match(/const mascotFrames\s*:/g) ?? []).length, 1);
  assert.equal((layout.match(/export function getLearnerHeroMascotFrame/g) ?? []).length, 1);
  for (const consumer of [hero, ...loading]) {
    assert.match(consumer, /import \{[^}]*getLearnerHeroMascotFrame[^}]*\} from ["'][^"']*learner-hero-layout["']/);
    assert.doesNotMatch(consumer, /const mascotFrames\s*:|function getLearnerHeroMascotFrame/);
  }
  assert.match(hero, /^["']use client["']/);
  assert.match(hero, /useLearnerEntrance\(/);
  for (const skeleton of loading) {
    assert.doesNotMatch(skeleton, /^["']use client["']/);
    assert.doesNotMatch(skeleton, /from ["'][^"']*abii-page-hero["']/);
  }
});

test("Dashboard and Settings use the complete measured source envelopes", async () => {
  for (const name of ["dashboard", "settings"]) {
    const src = "/dashboard-hero/" + name + ".png";
    const png = await readFile("public" + src);
    const frame = getLearnerHeroMascotFrame(src);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1122, 1402]);
    assert.deepEqual([frame.width, frame.height], [1122, 1402]);
    assert.equal(frame.fit, "contain");
    assert.ok(hasFramedHeroArtwork(src));
    const [left, top, right, bottom] = mobileMascotMeasurements[src].safety;
    const ratio = (right - left) / (bottom - top);
    assert.equal((framedHeroArtStyle(src) as Record<string, number>)["--hero-safe-ratio"], ratio);
    const style = frame.imageStyle;
    const percentage = (value: string) => parseFloat(value) / 100;
    assert.ok(Math.abs(percentage(style.left) + percentage(style.width) * left / frame.width) < 1e-9);
    assert.ok(Math.abs(percentage(style.top) + percentage(style.height) * top / frame.height) < 1e-9);
    assert.ok(Math.abs(percentage(style.left) + percentage(style.width) * right / frame.width - 1) < 1e-9);
    assert.ok(Math.abs(percentage(style.top) + percentage(style.height) * bottom / frame.height - 1) < 1e-9);
    assert.ok(Math.abs((frame.width / percentage(style.width)) / (frame.height / percentage(style.height)) / ratio - 1) < 1e-9);
  }
  assert.equal(hasFramedHeroArtwork("/dashboard-hero/review.png"), false);
});

test("framed hero fits both tracks across viewport and workspace widths", async () => {
  const hero = await source("components/ui/abii-page-hero.tsx");
  const skeleton = await source("components/ui/main-page-skeletons.tsx");
  // The skeleton draws a placeholder block, so only the loaded hero needs the image slot.
  assert.ok(hero.includes("framedHeroLayout.image"));
  for (const consumer of [hero, skeleton]) {
    for (const slot of ["grid", "copy", "art", "frame"]) {
      assert.ok(consumer.includes("framedHeroLayout." + slot));
    }
    assert.ok(consumer.includes("framedHeroArtStyle("));
  }
  assert.match(framedHeroLayout.art, /col-start-2 row-start-1/);
  assert.ok(framedHeroLayout.art.includes("[container-type:size]"));
  assert.ok(framedHeroLayout.art.includes("mb-0"));
  assert.doesNotMatch(framedHeroLayout.art, /\b(?:mb|pb|py)-(?!0\b)/);
  assert.ok(framedHeroLayout.art.includes("items-end"));
  assert.equal(framedHeroLayout.entrance, "[--hero-art-enter-y:0px]");
  assert.match(hero, /useLearnerEntrance\(heroRef, headingId \?\? variant, learner && animateEntrance, undefined, framed\)/);
  const motion = await source("components/motion/learner-hero-entrance.ts");
  assert.match(motion, /mascot && stationaryMascot \? 0 : motion.distance/);
  assert.match(motion, /prefersReducedMotionNow\(\)/);
  assert.ok(framedHeroLayout.frame.includes("min(100cqw,calc(100cqh"));
  let widthLimited = false;
  let heightLimited = false;
  for (const ratio of [1121 / 1399, 1118 / 1402]) {
  for (const viewport of [320, 360, 375, 390, 393, 430, 639, 640, 768, 1024, 1279, 1280, 1440, 1920]) {
    for (const sidebar of viewport >= 1024 ? [0, 256, 288] : [0]) {
      const heroWidth = viewport - sidebar - (viewport >= 768 ? 48 : 32);
      const mobile = viewport < 640;
      const heroHeight = viewport >= 1280 ? 280 : viewport >= 768 ? 240 : 180;
      for (const height of [heroHeight, heroHeight + 100]) {
        const artWidth = mobile ? (heroWidth - 12 - 8) / 2 - 12 :
          heroWidth * 0.4 - (viewport >= 1024 ? 32 : 24);
        const artHeight = height - 12;
        const width = Math.min(artWidth, artHeight * ratio, 260 * ratio);
        const art = width / ratio;
        assert.ok(width > 0 && width <= artWidth + 1e-9 && art <= artHeight + 1e-9);
        const artBottom = height;
        const artTop = artBottom - art;
        assert.ok(artTop >= 12 - 1e-9);
        assert.equal(artBottom, height); // Both safety envelopes reach the canvas bottom.
        widthLimited ||= Math.abs(width - artWidth) < 1e-9;
        heightLimited ||= Math.abs(art - artHeight) < 1e-9;
      }
    }
  }
  }
  assert.ok(widthLimited && heightLimited);
});
