import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  collectionDelay, intersectsViewport, learnerEntranceDelay, learnerMotion,
} from "../components/motion/learner-motion-policy";

const source = (path: string) => readFile(path, "utf8");

test("learner entrance timing remains short and bounded", () => {
  assert.equal(learnerMotion.card.duration, 0.45);
  assert.deepEqual([0, 0.12, 0.24, 0.36, -1].map(learnerEntranceDelay), [0, 0.12, 0.24, 0.24, 0]);
  assert.deepEqual([0, 1, 2, 3, 4].map(i => collectionDelay(i)), [0, 0.12, 0.24, 0.24, 0.24]);
});

test("viewport entry requires actual overlap at the current scroll position", () => {
  const viewport = { top: 100, bottom: 700, left: 200, right: 1000 };
  const bounds = { top: 700, bottom: 900, left: 220, right: 500 };
  assert.equal(intersectsViewport(bounds, viewport), false);
  assert.equal(intersectsViewport({ ...bounds, top: 699 }, viewport), true);
  assert.equal(intersectsViewport({ ...bounds, top: 200, bottom: 200 }, viewport), false);
  assert.equal(intersectsViewport({ ...bounds, top: 200, bottom: 300, left: 0, right: 100 }, viewport), false);
});

test("learner routes coordinate ready heroes and independent reveals without a shell fade", async () => {
  const [shell, transition, hero, entrance, reveals, workspace, review] = await Promise.all([
    source("components/app-shell.tsx"), source("components/motion/page-transition.tsx"),
    source("components/ui/abii-page-hero.tsx"), source("components/motion/learner-hero-entrance.ts"),
    source("components/motion/scroll-reveal.tsx"), source("components/subjects/workspace-frame.tsx"),
    source("components/review/review-frame.tsx"),
  ]);
  assert.match(shell, /<PageTransition learner>/);
  assert.match(transition, /value=\{learner \? pathname : null\}/);
  assert.doesNotMatch(transition, /key=\{pathname\}|animate=|initial=/);
  assert.match(hero, /legacyEntrance = animateEntrance && !coordinated/);
  assert.match(entrance, /!ready \|\| !hero/);
  assert.match(entrance, /observeOnce\(/);
  assert.match(reveals, /if \(hasRevealed.current\) return/);
  assert.match(reveals, /revealFocused/);
  assert.match(reveals, /observeOnce\(element, root, 0/);
  for (const frame of [workspace, review]) assert.match(frame, /<EntranceReady ready=\{ready\}>/);
});

test("learner entrances settle to native visible styles and cancel safely", async () => {
  const [reveals, hero] = await Promise.all([
    source("components/motion/scroll-reveal.tsx"),
    source("components/motion/learner-hero-entrance.ts"),
  ]);
  for (const implementation of [reveals, hero]) {
    assert.match(implementation, /fill: "backwards"/);
    assert.match(implementation, /catch \{/);
    assert.match(implementation, /\.cancel\(\)/);
    assert.match(implementation, /playState !== "finished"/);
  }
  const learnerBranch = reveals.slice(reveals.indexOf("if (route !== null) {"), reveals.indexOf("// Admin and public consumers"));
  assert.doesNotMatch(learnerBranch, /controls\.(set|start)/);
  assert.match(learnerBranch, /if \(initiallyVisible\) enter\(\)/);
  assert.match(learnerBranch, /observeOnce\(element, root, 0/);
});

test("nested surfaces retain independent ownership and tabs stay mounted", async () => {
  const [reveals, tabs, workspace] = await Promise.all([
    source("components/motion/scroll-reveal.tsx"),
    source("components/subjects/workspace-controls.tsx"),
    source("components/subjects/workspace-frame.tsx"),
  ]);
  assert.doesNotMatch(reveals, /SurfaceOwnerContext/);
  assert.match(tabs, /hidden=\{!active\}/);
  assert.match(workspace, /artwork !== "pending"/);
  assert.match(workspace, /\{ready && <div className="@container/);
});

test("history traversal restores the learner scroll root and releases observers", async () => {
  const restoration = await source("components/motion/use-learner-scroll-restoration.ts");
  assert.match(restoration, /popstate/);
  assert.match(restoration, /traversal.current === pathname \? positions.current.get\(pathname\)/);
  assert.match(restoration, /observer.disconnect\(\)/);
  assert.match(restoration, /removeEventListener\("wheel"/);
});
