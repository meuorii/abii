import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { dashboardHeroHeightClass, getLearnerHeroMascotFrame } from "../components/ui/learner-hero-layout";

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
