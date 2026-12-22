import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { compile } from "tailwindcss";
import { BADGE_CATALOG } from "../lib/badges/catalog";
import { profileLayout } from "../components/profile/profile-layout";
import { learnerHeroLayout, learnerHeroMobileArt, mobileMascotMeasurements, mobileMascotOpticalTarget } from "../components/ui/learner-hero-layout";

const root = process.cwd();

test("shared skeleton exports decorative block, circle, card, and loading region primitives", async () => {
  const source = await readFile(`${root}/components/ui/skeleton.tsx`, "utf8");
  assert.match(source, /export function SkeletonBlock/);
  assert.match(source, /export function SkeletonCircle/);
  assert.match(source, /export function SkeletonCard/);
  assert.match(source, /export function SkeletonRegion/);
  assert.match(source, /aria-hidden="true"/);
  assert.match(source, /role="status"/);
});

test("shared shimmer uses one tokenized 2 second sweep and becomes static for reduced motion", async () => {
  const css = await readFile(`${root}/app/globals.css`, "utf8");
  assert.match(css, /--skeleton-base:\s*#F2E7EB/i);
  assert.match(css, /--skeleton-highlight:/i);
  assert.match(css, /@keyframes skeleton-shimmer/);
  assert.match(css, /2s\s+linear\s+infinite/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.abii-skeleton::after\s*\{\s*animation:\s*none/);
});

test("page and badge loaders share primitives without client-side motion or independent pulse styling", async () => {
  const [page, badges, review] = await Promise.all([
    readFile(`${root}/components/ui/page-loading-skeleton.tsx`, "utf8"),
    readFile(`${root}/components/badges/badges-page-skeleton.tsx`, "utf8"),
    readFile(`${root}/components/review/review-skeletons.tsx`, "utf8"),
  ]);
  assert.doesNotMatch(page, /"use client"/);
  assert.match(page, /study-page-skeletons/);
  assert.match(review, /SkeletonBlock/);
  assert.match(badges, /SkeletonBlock/);
  assert.doesNotMatch(page + review + badges, /animate-pulse|motion-safe:animate-pulse/);
});

test("learner hero skeletons share the rendered hero's responsive dimensions and preserve mascot space", async () => {
  const [hero, main, review, workspace, geometry] = await Promise.all([
    readFile(`${root}/components/ui/abii-page-hero.tsx`, "utf8"),
    readFile(`${root}/components/ui/main-page-skeletons.tsx`, "utf8"),
    readFile(`${root}/components/review/review-skeletons.tsx`, "utf8"),
    readFile(`${root}/components/subjects/workspace-skeleton.tsx`, "utf8"),
    readFile(`${root}/components/ui/learner-hero-layout.ts`, "utf8"),
  ]);
  assert.match(geometry, /export function getLearnerHeroMascotFrame/);
  assert.match(hero, /getLearnerHeroMascotFrame\(mascotSrc\)/);
  assert.match(hero, /min-h-\[180px\].*sm:min-h-\[240px\].*lg:min-h-\[280px\]/);
  assert.match(hero, /left-\[60%\].*right-3.*sm:right-6.*lg:right-8/);
  assert.match(main, /getLearnerHeroMascotFrame\(src\)/);
  assert.match(main, /frame\.fit === "contain" \? "object-contain object-bottom" : "object-cover object-bottom"/);
  assert.match(review, /min-h-\[180px\].*grid-cols-\[3fr_2fr\].*sm:min-h-\[240px\].*lg:min-h-\[280px\]/);
  for (const source of [hero, main, review, workspace]) {
    for (const slot of ["border", "grid", "copy", "art", "frame"]) assert.ok(source.includes("learnerHeroLayout." + slot));
  }
  assert.match(hero, /learner \? learnerHeroLayout.border : "border-border"/);
  assert.match(main, /learner \? learnerHeroLayout.border : "border-border"/);
});

test("mobile hero frame, type and image offsets compile under the shared 640px breakpoint", async () => {
  const compiler = await compile('@theme { --breakpoint-sm: 40rem; } @tailwind utilities;');
  const css = compiler.build(Object.values(learnerHeroLayout).join(" ").split(/\s+/));
  const globals = await readFile(`${root}/app/globals.css`, "utf8");
  assert.match(css, /@media \(width < 40rem\)/);
  assert.match(css, /grid-template-columns: minmax\(0,1fr\) minmax\(0,1fr\)/);
  assert.match(css, /container-type:\s*size/);
  assert.match(css, /--hero-mobile-frame-width:\s*min\(100cqw,\s*calc\(100cqh\s*\*\s*var\(--hero-mobile-art-ratio\)\),\s*var\(--hero-mobile-optical-width\)\)/);
  assert.match(css, /margin-left:\s*clamp\(0px,\s*calc\(50cqw - var\(--hero-mobile-frame-width\)\s*\*\s*var\(--hero-mobile-optical-center\)\),\s*calc\(100cqw - var\(--hero-mobile-frame-width\)\)\)/);
  assert.match(css, /--hero-art-enter-y:\s*-6px/);
  assert.match(globals, /translateY\(var\(--hero-art-enter-y, 8px\)\)/);
  assert.match(css, /aspect-ratio:\s*var\(--hero-mobile-art-ratio\)\s*!important/);
  assert.match(css, /width:\s*var\(--hero-mobile-image-width\)\s*!important/);
  assert.match(css, /position:\s*static/);
  for (const token of ["eyebrow", "heading", "description"]) {
    assert.ok(css.includes(`font-size: var(--hero-mobile-${token})`));
    assert.ok(globals.includes(`--hero-mobile-${token}: clamp(`));
  }
});

test("mobile mascot frames preserve the full alpha bounds for wide and tall poses", () => {
  const art = (src: string, width: number, height: number) =>
    learnerHeroMobileArt(`/dashboard-hero/${src}.png`, width, height) as Record<string, string | number>;
  for (const [name, width, height, left, top, right, bottom] of [
    ["dashboard", 1122, 1402, 0, 3, 1121, 1402],
    ["review", 1122, 1402, 0, 0, 1108, 1402],
    ["settings", 1122, 1402, 0, 0, 1118, 1402],
    ["notifications", 1122, 1402, 0, 63, 1100, 1402],
  ] as const) {
    const bounds = art(name, width, height);
    const pct = (value: string) => Number.parseFloat(String(bounds["--hero-mobile-image-" + value]));
    assert.equal(bounds["--hero-mobile-art-ratio"], (right - left) / (bottom - top));
    for (const [origin, size, start, end, full] of [
      ["left", "width", left, right, width], ["top", "height", top, bottom, height],
    ] as const) {
      assert.ok(Math.abs(pct(origin) + pct(size) * start / full) < 0.00001);
      assert.ok(Math.abs(pct(origin) + pct(size) * end / full - 100) < 0.00001);
    }
  }
});

test("all nine mobile mascot calibrations preserve strict containment at six widths", async () => {
  const dimensions = {
    dashboard: [1122, 1402], "my-subjects": [1122, 1268], review: [1122, 1402],
    progress: [1122, 1284], badges: [1254, 1254], settings: [1122, 1402],
    "profile-hero": [1122, 1402], complete: [1254, 1191], notifications: [1122, 1402],
  };
  assert.deepEqual(Object.keys(mobileMascotMeasurements).sort(),
    Object.keys(dimensions).map(name => `/dashboard-hero/${name}.png`).sort());
  const referenceCaps: number[] = [];
  for (const [name, expected] of Object.entries(dimensions)) {
    const src = `/dashboard-hero/${name}.png`;
    const png = await readFile("public" + src);
    assert.equal(png.toString("ascii", 12, 16), "IHDR");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], expected);
    const { safety: [l, t, r, b], optical: [ol, ot, or, ob], opticalArea } = mobileMascotMeasurements[src];
    assert.ok(0 <= l && l <= ol && ol < or && or <= r && r <= expected[0]);
    assert.ok(0 <= t && t <= ot && ot < ob && ob <= b && b <= expected[1]);
    assert.ok(opticalArea > 0 && opticalArea <= (or - ol) * (ob - ot));
    const css = learnerHeroMobileArt(src, expected[0], expected[1]) as Record<string, string | number>;
    const ratio = Number(css["--hero-mobile-art-ratio"]);
    const center = Number(css["--hero-mobile-optical-center"]);
    const targetWidth = parseFloat(String(css["--hero-mobile-optical-width"]));
    assert.equal(ratio, (r - l) / (b - t));
    assert.equal(center, ((ol + or) / 2 - l) / (r - l));
    assert.ok(Math.abs(targetWidth / (r - l) * Math.sqrt(opticalArea) - mobileMascotOpticalTarget) < 1e-8);
    if (name === "dashboard" || name === "settings") continue; // These use the shared framed layout.
    if (name !== "complete") referenceCaps.push(Math.min(164.5 / (r - l), 170 / (b - t)) * Math.sqrt(opticalArea));
    for (const vp of [320, 375, 390, 393, 430, 639]) {
      const hero = vp - 32;
      const cell = (hero - 12 - 6 - 8) / 2;
      const availableWidth = cell - 3;
      const width = Math.min(availableWidth, 170 * ratio, targetWidth);
      const height = width / ratio;
      const shift = Math.max(0, Math.min(availableWidth / 2 - width * center, availableWidth - width));
      assert.ok(width > 0 && height > 0 && height <= 170 + 1e-8);
      assert.ok(shift >= 0 && shift + width <= availableWidth + 1e-8);
      assert.ok(Math.abs(width / (r - l) - height / (b - t)) < 1e-8);
      const right = 6 + 3 + availableWidth - shift - width;
      const topDuringEntry = 180 - 2 - height - 6;
      for (const y of [2, topDuringEntry]) {
        assert.ok(Math.hypot(Math.max(0, 16 - right), Math.max(0, 16 - y)) <= 16);
      }
      assert.ok(2 + (b - ob) * width / (r - l) === 2);
    }
  }
  assert.ok(Math.abs(Math.max(...referenceCaps) - mobileMascotOpticalTarget) < 1e-8);
});

function assertSectionOrder(source: string, component: string, sections: string[]) {
  const start = source.indexOf(`export function ${component}`);
  assert.notEqual(start, -1, `${component} exists`);
  const next = source.indexOf("\nexport function ", start + 1);
  const body = source.slice(start, next === -1 ? undefined : next);
  let previous = -1;
  for (const section of sections) {
    const aliases: Record<string, string[]> = {
      hero: ["<MainPageHeroSkeleton", "<Hero ", 'data-skeleton-section="hero"'],
      breadcrumb: ["<Breadcrumb", "<Crumb ", 'data-skeleton-section="breadcrumb"'],
      "completion-hero": ["<CompletionHero", 'data-skeleton-section="completion-hero"'],
      "review-progress": ["<SessionProgressSkeleton", 'data-skeleton-section="review-progress"'],
      results: ["<ResultPanel", 'data-skeleton-section="results"'],
    };
    const index = (aliases[section] ?? [`data-skeleton-section="${section}"`]).reduce((found, needle) => Math.max(found, body.indexOf(needle)), -1);
    assert.ok(index > previous, `${component} contains ${section} in order`);
    previous = index;
  }
}

test("main page skeletons follow each real page's primary section order", async () => {
  const source = await readFile(`${root}/components/ui/main-page-skeletons.tsx`, "utf8");
  assertSectionOrder(source, "DashboardSkeleton", ["hero"]);
  const dashboard = source.slice(source.indexOf("export function DashboardSkeleton"), source.indexOf("export function SubjectsSkeleton"));
  assert.match(dashboard, /MainPageHeroSkeleton[\s\S]*<DashboardReviewCalendarSkeleton/);
  assert.doesNotMatch(dashboard, /statistics|subjects|featured-badges/);
  const dashboardReviewSkeleton = await readFile(`${root}/components/dashboard/dashboard-review-calendar-skeleton.tsx`, "utf8");
  assertSectionOrder(dashboardReviewSkeleton, "DashboardReviewSkeleton", ["due-review", "review-breakdown"]);
  assertSectionOrder(dashboardReviewSkeleton, "DashboardCalendarSkeleton", ["study-calendar"]);
  assert.match(dashboardReviewSkeleton, /function DashboardReviewCalendarSkeleton[\s\S]*<DashboardReviewSkeleton[\s\S]*<DashboardCalendarSkeleton/);
  assert.match(dashboardReviewSkeleton, /StudyCalendarPlotSkeleton/);
  assert.match(dashboardReviewSkeleton, /dashboardReviewStackClass[\s\S]*?dashboardReviewPairClass[\s\S]*?className=\{dashboardReviewFocusClass\}[\s\S]*?className=\{dashboardReviewNumberClass\}[\s\S]*?className=\{dashboardReviewActionsClass\}[\s\S]*?\{hasBreakdown &&[\s\S]*?className=\{dashboardReviewBreakdownClass\}[\s\S]*?className=\{dashboardReviewMetadataClass\}/);
  assert.match(dashboardReviewSkeleton, /className=\{dashboardCalendarSectionClass\}[\s\S]*<StudyCalendarPlotSkeleton/);
  assert.match(dashboardReviewSkeleton, /className=\{dashboardCalendarFooterClass\}/);
  const calendarPlotSkeleton = await readFile(`${root}/components/dashboard/study-calendar-skeleton.tsx`, "utf8");
  assert.match(calendarPlotSkeleton, /STUDY_CALENDAR_WEEKDAYS\.map/);
  assert.match(calendarPlotSkeleton, /studyCalendarCellRect\(day, geometry\)/);
  assert.match(calendarPlotSkeleton, /width > 0 \? fitStudyCalendar\(range, width\)/);
  assert.match(calendarPlotSkeleton, /grid-cols-\[repeat\(var\(--placeholder-weeks\),minmax\(0,1fr\)\)\]/);
  assert.doesNotMatch(calendarPlotSkeleton, /width \|\|/);
  assert.doesNotMatch(dashboardReviewSkeleton, /ReviewReminderMascot|review-reminder/);
  assert.match(source, /function SubjectsSkeleton\(\)[\s\S]*?<WorkspaceSkeleton kind="folders" tabs="library"/);
  assertSectionOrder(source, "ProgressSkeleton", ["hero", "learning-overview", "study-activity", "learning-breakdown", "study-insights"]);
  assertSectionOrder(source, "SettingsSkeleton", ["hero", "study-preferences", "sound-feedback", "notification-preferences", "data-privacy", "danger-zone"]);
  assertSectionOrder(source, "ProfileSkeleton", ["hero", "personal-identity", "account-verification", "personal-information", "password-security", "delete-account"]);
  assertSectionOrder(source, "NotificationsSkeleton", ["hero"]);
  assert.match(source, /function NotificationsSkeleton\(\)[\s\S]*?<NotificationInboxSkeleton/);
  assert.doesNotMatch(source, /data-skeleton-section="(?:unread-summary|notification-guide)"/);
  assert.doesNotMatch(source, /<(?:button|input|select|textarea|a)(?:\s|>)/i);
});

test("the Badges page and its skeleton share the collection canvas geometry", async () => {
  const [overview, loaded, tile, badges] = await Promise.all([
    readFile(`${root}/components/badges/badges-overview.tsx`, "utf8"),
    readFile(`${root}/components/badges/badges-page.tsx`, "utf8"),
    readFile(`${root}/components/badges/badge-card.tsx`, "utf8"),
    readFile(`${root}/components/badges/badges-page-skeleton.tsx`, "utf8"),
  ]);
  const rendered = overview + loaded + tile;
  for (const utility of ["surface", "overview", "ring", "rarityGrid", "medal", "toolbar", "statuses", "filterToggle", "galleryGrid", "artwork", "name", "metadata"]) {
    assert.match(rendered, new RegExp("layout\\." + utility + "\\b", "i"));
    assert.match(badges, new RegExp("layout\\." + utility + "\\b"));
  }
  assert.doesNotMatch(rendered + badges, /LearnerStatCard|SkeletonCard/);
});

test("Badges skeleton follows the hero and three collection surfaces", async () => {
  const source = await readFile(`${root}/components/badges/badges-page-skeleton.tsx`, "utf8");
  assertSectionOrder(source, "BadgesPageSkeleton", ["hero", "collection-progress", "rarity", "badge-grid"]);
  assert.match(source, /items=\{catalog\}/);
  assert.match(source, /badgeRarities\.map/);
  assert.match(source, /badgeStatuses\.map/);
  assert.doesNotMatch(source, /data-skeleton-stat=/);
  assert.doesNotMatch(source, /<(?:button|input|select|textarea|a)(?:\s|>)/i);
});

test("Profile route uses the shared Profile skeleton variant and accessible loading region", async () => {
  const [route, page] = await Promise.all([
    readFile(`${root}/app/(authenticated)/profile/loading.tsx`, "utf8"),
    readFile(`${root}/components/ui/page-loading-skeleton.tsx`, "utf8"),
  ]);
  assert.match(route, /variant="profile"/);
  assert.match(page, /case "profile"/);
  assert.match(page, /ProfileSkeleton/);
  assert.match(page, /Loading profile page/);
});

test("Profile shares its content-sized account stacks and right-column Delete Account with the static skeleton", async () => {
  const [loaded, skeletonSource] = await Promise.all([
    readFile(`${root}/components/profile/profile-client.tsx`, "utf8"),
    readFile(`${root}/components/ui/main-page-skeletons.tsx`, "utf8"),
  ]);
  const skeleton = skeletonSource.slice(skeletonSource.indexOf("export function ProfileSkeleton"), skeletonSource.indexOf("export function NotificationsSkeleton"));
  for (const utility of ["workspace", "container", "stack", "accountGrid", "identityBand", "card", "avatar", "verificationIcon", "inputSize"]) {
    const reference = new RegExp("layout\\." + utility + "\\b");
    assert.match(loaded, reference);
    assert.match(skeleton, reference);
  }
  assert.match(loaded, /layout\.stack\}>\s*<ScrollReveal[^>]*>\s*<section[^>]*data-testid="personal-information"[^]*?<\/ScrollReveal>\s*<ScrollReveal[^>]*>\s*<section[^>]*data-testid="password-security"/);
  assert.match(skeleton, /layout\.stack\}>\s*<section data-skeleton-section="personal-information"[^]*?<\/section>\s*<section data-skeleton-section="password-security"/);
  assert.match(loaded, /data-testid="password-security"[^]*?<\/section>\s*<\/ScrollReveal>\s*<ScrollReveal[^>]*>\s*<section[^>]*data-testid="delete-account"[^]*?<\/section>\s*<\/ScrollReveal>\s*<\/div>\s*<\/div>/);
  assert.match(skeleton, /data-skeleton-section="password-security"[^]*?<\/section>\s*<section data-skeleton-section="delete-account"[^]*?<\/section>\s*<\/div>\s*<\/div>/);
  assert.doesNotMatch(profileLayout.card, /\bh-full\b/);
  assert.match(profileLayout.accountGrid, /\bitems-start\b/);
  assert.equal((loaded.match(/preset="card"[^>]*rootMargin="0px" revealOnFocus/g) ?? []).length, 5);
  assert.doesNotMatch(skeleton, /<form\b|<input\b|<button\b|<StaggerItem\b|<ScrollReveal\b/);
  const utilities = await compile("@tailwind utilities;");
  const css = utilities.build([profileLayout.accountGrid, profileLayout.identityBand, profileLayout.avatar].join(" ").split(/\s+/));
  assert.match(css, /@container profile \(width >= 38rem\)[\s\S]*?grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /@container profile \(width >= 54rem\)[\s\S]*?grid-template-columns: minmax\(0,1fr\) minmax\(0,2fr\)/);
});

test("Notifications route uses the shared cursor-pagination skeleton geometry", async () => {
  const [route, page, main, inbox] = await Promise.all([
    readFile("app/(authenticated)/notifications/loading.tsx", "utf8"),
    readFile("components/ui/page-loading-skeleton.tsx", "utf8"),
    readFile("components/ui/main-page-skeletons.tsx", "utf8"),
    readFile("components/notifications/notification-inbox-skeleton.tsx", "utf8"),
  ]);
  assert.match(route, /variant="notifications"/);
  assert.match(page, /case "notifications"/);
  assert.match(main, /MainPageHeroSkeleton variant="notifications"/);
  assert.match(inbox, /data-skeleton-section="notification-inbox"/);
  assert.match(inbox, /NOTIFICATION_PAGE_SIZE \/ 2/);
  assert.match(inbox, /<LearnerPaginationSkeleton className=\{layout.pagination\}/);
  assert.doesNotMatch(inbox, /unread-summary|notification-preferences|notification-guide/);
});

test("Featured Badges keeps one streamed fallback implementation for route and local boundaries", async () => {
  const [stream, content] = await Promise.all([
    readFile(`${root}/components/badges/featured-badges-stream.tsx`, "utf8"),
    readFile(`${root}/components/badges/featured-badges-skeleton-content.tsx`, "utf8"),
  ]);
  assert.match(stream, /<SkeletonRegion label=\{`Loading \$\{title\}`\}/);
  assert.match(stream, /<FeaturedBadgesSkeletonContent surface=\{surface\}\s*\/>/);
  assert.match(content, /export function FeaturedBadgesSkeletonContent/);
  assert.match(content, /UnknownCollectionPlaceholder/);
});

async function collectionState(items: readonly unknown[] | null, visibleLimit?: number) {
  const collectionStateModule = await import("../components/ui/collection-loading-state").catch(() => null);
  assert.ok(collectionStateModule, "the collection loading state resolver should exist");
  return collectionStateModule.resolveCollectionSkeletonState(items, visibleLimit);
}

test("unknown and empty collections never produce fabricated item placeholders", async () => {
  assert.deepEqual(await collectionState(null), { kind: "unknown" });
  assert.deepEqual(await collectionState([]), { kind: "empty" });
});

test("local collection refresh keeps successfully loaded content visible", async () => {
  const collectionStateModule = await import("../components/ui/collection-loading-state").catch(() => null);
  assert.ok(collectionStateModule, "the collection loading state resolver should exist");
  assert.equal(typeof collectionStateModule.getCollectionLoadingPresentation, "function", "the collection refresh presentation rule should exist");
  assert.equal(collectionStateModule.getCollectionLoadingPresentation(false, false), "initial-skeleton");
  assert.equal(collectionStateModule.getCollectionLoadingPresentation(true, false), "content");
  assert.equal(collectionStateModule.getCollectionLoadingPresentation(true, true), "content");
  assert.equal(collectionStateModule.getCollectionLoadingPresentation(false, true), "content");
});

test("loaded collection metadata never crosses subject or folder scopes", async () => {
  const collectionStateModule = await import("../components/ui/collection-loading-state").catch(() => null);
  assert.ok(collectionStateModule, "the collection loading state resolver should exist");
  assert.equal(typeof collectionStateModule.isCollectionScopeLoaded, "function", "collection loaded state should be scoped");
  assert.equal(collectionStateModule.isCollectionScopeLoaded("subject-a:all", "subject-a:all"), true);
  assert.equal(collectionStateModule.isCollectionScopeLoaded("subject-a:all", "subject-b:all"), false);
  assert.equal(collectionStateModule.isCollectionScopeLoaded("subject-a:folder-1", "subject-a:folder-2"), false);
});

test("known collections preserve exact visible identity and respect the rendered window", async () => {
  const subjects = ["one", "two", "three", "four", "five"];
  assert.deepEqual(await collectionState(subjects.slice(0, 1)), { kind: "known", items: ["one"] });
  assert.deepEqual(await collectionState(subjects.slice(0, 2)), { kind: "known", items: ["one", "two"] });
  assert.deepEqual(await collectionState(subjects, 5), { kind: "known", items: subjects });
  assert.deepEqual(await collectionState(subjects, 2), { kind: "known", items: ["one", "two"] });
  const many = Array.from({ length: 100 }, (_, index) => index);
  assert.deepEqual(await collectionState(many, 10), { kind: "known", items: many.slice(0, 10) });
});

test("Badge catalog loading quantity follows the fixed product catalog, not unlocked account data", async () => {
  const state = await collectionState(BADGE_CATALOG);
  assert.equal(state.kind, "known");
  if (state.kind === "known") assert.equal(state.items.length, BADGE_CATALOG.length);
});

test("Subjects V3 skeletons follow the route hierarchy and share collection and editor geometry", async () => {
  const [study, workspace] = await Promise.all([
    readFile(`${root}/components/ui/study-page-skeletons.tsx`, "utf8"),
    readFile(`${root}/components/subjects/workspace-skeleton.tsx`, "utf8"),
  ]);
  assert.match(study, /function SubjectDetailSkeleton[\s\S]*?<WorkspaceSkeleton kind="topics" tabs="subject"/);
  assert.match(study, /function SubjectFolderDetailSkeleton[\s\S]*?<WorkspaceSkeleton kind="subjects"/);
  assert.match(study, /function TopicDetailSkeleton[\s\S]*?<WorkspaceSkeleton kind="flashcards"/);
  assertSectionOrder(workspace, "WorkspaceSkeleton", ["breadcrumb", "hero", "tabs", "collection-toolbar", "collection"]);
  assert.match(workspace, /className=\{editorCanvasClass\}/);
  assert.match(workspace, /Math.min\(count \?\? pageSize, pageSize\)/);
  assert.match(workspace, /count > pageSize\) && <LearnerPaginationSkeleton/);
  assert.doesNotMatch(workspace, /StudyStatisticsSkeleton|topic-folders|review-reminder|<button|<input|<select/);
});

test("Review route loaders follow the four approved compositions", async () => {
  const [source, layout] = await Promise.all([
    readFile(`${root}/components/review/review-skeletons.tsx`, "utf8"),
    readFile(`${root}/components/review/review-layout.ts`, "utf8"),
  ]);
  assertSectionOrder(source, "ReviewSkeleton", ["hero", "today-practice", "review-workspace"]);
  assertSectionOrder(source, "ReviewSetupSkeleton", ["breadcrumb", "hero", "review-filter", "scope", "quiz-modes", "summary", "scope-mastery"]);
  assertSectionOrder(source, "QuizSessionSkeleton", ["breadcrumb", "hero", "question", "session-details"]);
  assertSectionOrder(source, "QuizCompletionSkeleton", ["breadcrumb", "hero", "results", "performance", "question-review", "next-actions"]);
  assert.match(source, /hasFeedback && <div data-skeleton-section="graded-feedback" className=\{[^\n]*\$\{quizFeedbackLayout\}/);
  assert.match(layout, /quizFeedbackLayout = "[^"]*min-h-36[^"]*grid-cols-\[40%_60%\][^"]*md:min-h-48/);
  assert.match(source, /renderer === "enumeration-identification" \? itemCount/);
  assert.match(source, /knownQuestionCount === 0/);
  assert.match(source, /className=\{reviewAttemptList\}><Rows[^>]*knownQuestionCount[^>]*className=\{attemptRow\}/);
  assert.doesNotMatch(source, /aria-checked|role="radio"|<button|<input|<select|<aside/);
});
