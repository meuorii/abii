import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { compile } from "tailwindcss";
import { BADGE_CATALOG } from "../lib/badges/catalog";
import { countBadgeStatuses, filterBadges } from "../components/badges/filtering";
import { badgeCollectionCounts, buildBadgeCollectionRing } from "../components/badges/collection-presentation";
import { badgeLayout } from "../components/badges/badges-layout";
import type { BadgePageItem } from "../components/badges/types";

const fixture = BADGE_CATALOG.map((badge, index) => ({
  ...badge,
  badgeId: badge.id,
  unlocked: index % 2 === 0,
  alreadyEarned: index % 2 === 0,
  progress: index % 2 === 0 ? badge.requirement.target : 0,
  target: badge.requirement.target,
  remaining: index % 2 === 0 ? 0 : badge.requirement.target,
  progressLabel: index % 2 === 0 ? "Requirement completed" : badge.instructions,
  evidenceCompleteness: "current-state" as const,
  image: badge.images.locked,
  unlockedAt: null,
})) as unknown as BadgePageItem[];

test("collection counts handle empty, zero, partial and complete catalogs", () => {
  assert.deepEqual(badgeCollectionCounts([]), { earned: 0, total: 0, remaining: 0, percent: null });
  const locked = fixture.find((badge) => !badge.unlocked)!;
  const earned = fixture.find((badge) => badge.unlocked)!;
  assert.deepEqual(badgeCollectionCounts([locked]), { earned: 0, total: 1, remaining: 1, percent: 0 });
  assert.deepEqual(badgeCollectionCounts([earned, locked]), { earned: 1, total: 2, remaining: 1, percent: 50 });
  assert.deepEqual(badgeCollectionCounts([earned]), { earned: 1, total: 1, remaining: 0, percent: 100 });
  assert.equal(buildBadgeCollectionRing(0, 1).series.length, 1, "zero earned draws only the track");
  assert.equal(buildBadgeCollectionRing(1, 1).series[1].data[0].itemStyle.borderRadius, 0, "complete ring has no seams");
});

test("badge page filters combine status, rarity, and category with accurate counts", () => {
  assert.equal(fixture.length, 18);
  assert.equal(filterBadges(fixture, "all", "all", "all").length, 18);
  assert.equal(filterBadges(fixture, "unlocked", "all", "all").length, 9);
  assert.equal(filterBadges(fixture, "locked", "all", "all").length, 9);

  const masteryRare = filterBadges(fixture, "locked", "rare", "mastery");
  assert.deepEqual(masteryRare.map((badge) => badge.id), ["memory-pro"]);
  assert.deepEqual(countBadgeStatuses(fixture, "rare", "mastery"), { all: 1, unlocked: 0, locked: 1 });
  assert.equal(filterBadges(fixture, "locked", "legendary", "mastery").length, 1);
  assert.equal(filterBadges(fixture, "unlocked", "common", "quiz-performance").length, 0);
});

test("the gallery keeps loaded filters, gated viewport entry, and an opt-in achievement modal", async () => {
  const [page, modal, overview, featured] = await Promise.all([
    readFile("components/badges/badges-page.tsx", "utf8"),
    readFile("components/badges/badge-details-modal.tsx", "utf8"),
    readFile("components/badges/badges-overview.tsx", "utf8"),
    readFile("components/badges/featured-badges.tsx", "utf8"),
  ]);
  assert.match(page, /countBadgeStatuses\(badges, rarity, category\)/);
  assert.match(page, /filterBadges\(badges, status, rarity, category\)/);
  assert.match(page, /<CollectionProgress badges=\{badges\}/);
  assert.match(page, /<RarityOverview badges=\{badges\}/);
  assert.match(page, /artwork !== "pending" && \(chartReady \|\| unavailable\)/);
  assert.match(page, /aria-expanded=\{filtersOpen\} aria-controls=\{filterId\}/);
  assert.match(page, /<BadgeDetailsModal badge=\{selectedBadge\}[^\n]* collection \/>/);
  assert.doesNotMatch(featured, /<BadgeDetailsModal[^>]*collection/);
  assert.match(overview, /onInitialReady=\{onChartReady\} onError=\{onChartReady\}/);
  assert.match(modal, /badge\.unlocked \? earnedDate\(badge\.unlockedAt\) : null/);
  assert.match(modal, /\{badge\.unlocked \? \([\s\S]*?role="status"[\s\S]*?Achievement completed[\s\S]*?<BadgeProgress badge=\{badge\} editorial/);
  assert.match(modal, /remainingRequirement\(badge\)/);
});

test("collection, rarity, and gallery use their own responsive container widths", async () => {
  const css = await compile("@theme { --breakpoint-lg: 64rem; --breakpoint-xl: 80rem; } @tailwind utilities;");
  const output = css.build([
    badgeLayout.overview, badgeLayout.rarityGrid, badgeLayout.galleryGrid, badgeLayout.artwork, badgeLayout.filterToggle,
  ].join(" ").split(" "));
  assert.match(output, /@container badges \(width >= 900px\)[\s\S]*?grid-template-columns: repeat\(2,/);
  assert.match(output, /@container rarity \(width >= 260px\)[\s\S]*?grid-template-columns: repeat\(4,/);
  assert.match(output, /@container gallery \(width >= 205px\)[\s\S]*?grid-template-columns: repeat\(2,/);
  assert.match(output, /@container gallery \(width >= 460px\)[\s\S]*?grid-template-columns: repeat\(3,/);
  assert.match(output, /@container gallery \(width >= 620px\)[\s\S]*?grid-template-columns: repeat\(4,/);
  assert.match(output, /clamp\(80px,\s*calc\(43cqw - 18px\),\s*128px\)/);
});
