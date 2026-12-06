import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { BADGE_CATALOG } from "../lib/badges/catalog";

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
  const [page, badges, study] = await Promise.all([
    readFile(`${root}/components/ui/page-loading-skeleton.tsx`, "utf8"),
    readFile(`${root}/components/badges/badges-page-skeleton.tsx`, "utf8"),
    readFile(`${root}/components/ui/study-page-skeletons.tsx`, "utf8"),
  ]);
  assert.doesNotMatch(page, /"use client"/);
  assert.match(page, /study-page-skeletons/);
  assert.match(study, /SkeletonBlock/);
  assert.match(badges, /SkeletonBlock/);
  assert.doesNotMatch(page + study + badges, /animate-pulse|motion-safe:animate-pulse/);
});

test("learner hero skeletons share the rendered hero's responsive dimensions and mascot alpha crop", async () => {
  const [hero, main, study] = await Promise.all([
    readFile(`${root}/components/ui/abii-page-hero.tsx`, "utf8"),
    readFile(`${root}/components/ui/main-page-skeletons.tsx`, "utf8"),
    readFile(`${root}/components/ui/study-page-skeletons.tsx`, "utf8"),
  ]);
  assert.match(hero, /export function getLearnerHeroMascotFrame/);
  assert.match(hero, /min-h-\[180px\].*sm:min-h-\[240px\].*lg:min-h-\[280px\]/);
  assert.match(hero, /left-\[60%\].*right-3.*sm:right-6.*lg:right-8/);
  assert.match(main, /getLearnerHeroMascotFrame\(src\)/);
  assert.match(study, /getLearnerHeroMascotFrame\(src\)/);
  assert.match(study, /HeroMascotSkeleton src="\/dashboard-hero\/review\.png"/);
  assert.match(main, /frame\.fit === "contain" \? "object-contain object-bottom" : "object-cover object-bottom"/);
  assert.match(study, /frame\.fit === "contain" \? "object-contain object-bottom" : "object-cover object-bottom"/);
});

function assertSectionOrder(source: string, component: string, sections: string[]) {
  const start = source.indexOf(`export function ${component}`);
  assert.notEqual(start, -1, `${component} exists`);
  const next = source.indexOf("\nexport function ", start + 1);
  const body = source.slice(start, next === -1 ? undefined : next);
  let previous = -1;
  for (const section of sections) {
    const aliases: Record<string, string[]> = {
      hero: ["<MainPageHeroSkeleton", '<StudyHero', '<CompletionHero', 'data-skeleton-section="hero"'],
      breadcrumb: ["<Breadcrumb", 'data-skeleton-section="breadcrumb"'],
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
  assertSectionOrder(dashboardReviewSkeleton, "DashboardReviewSkeleton", ["due-review"]);
  assertSectionOrder(dashboardReviewSkeleton, "DashboardCalendarSkeleton", ["study-calendar"]);
  assert.match(dashboardReviewSkeleton, /function DashboardReviewCalendarSkeleton[\s\S]*<DashboardReviewSkeleton[\s\S]*<DashboardCalendarSkeleton/);
  assert.match(dashboardReviewSkeleton, /StudyCalendarPlotSkeleton/);
  assert.match(dashboardReviewSkeleton, /dashboardReviewStructureClass[\s\S]*dashboardReviewBodyClass[\s\S]*dashboardReviewMetadataClass/);
  assert.match(dashboardReviewSkeleton, /className=\{dashboardCalendarFooterClass\}/);
  const calendarPlotSkeleton = await readFile(`${root}/components/dashboard/study-calendar-skeleton.tsx`, "utf8");
  assert.match(calendarPlotSkeleton, /STUDY_CALENDAR_WEEKDAYS\.map/);
  assert.match(calendarPlotSkeleton, /studyCalendarCellRect\(day, geometry\)/);
  assert.match(calendarPlotSkeleton, /width > 0 \? fitStudyCalendar\(range, width\)/);
  assert.match(calendarPlotSkeleton, /grid-cols-\[repeat\(var\(--placeholder-weeks\),minmax\(0,1fr\)\)\]/);
  assert.doesNotMatch(calendarPlotSkeleton, /width \|\|/);
  assert.doesNotMatch(dashboardReviewSkeleton, /ReviewReminderMascot|review-reminder/);
  assertSectionOrder(source, "SubjectsSkeleton", ["hero", "subject-controls", "subject-grid"]);
  assertSectionOrder(source, "ReviewSkeleton", ["hero", "review-overview", "today-practice", "review-progress", "due-review-queue", "continue-learning", "recent-subjects", "review-by-topic"]);
  assertSectionOrder(source, "ProgressSkeleton", ["hero", "summary", "study-activity", "overall-mastery", "subject-performance", "topic-mastery", "needs-more-practice", "recent-sessions", "featured-badges"]);
  assertSectionOrder(source, "SettingsSkeleton", ["hero", "study-preferences", "quiz-sound-effects", "data-privacy", "notification-preferences", "danger-zone"]);
  assertSectionOrder(source, "ProfileSkeleton", ["hero", "account-overview", "personal-information", "password-security", "danger-zone"]);
  assertSectionOrder(source, "NotificationsSkeleton", ["hero"]);
  assert.match(source, /data-skeleton-section="unread-summary" className="order-1/);
  assert.match(source, /data-skeleton-section="notification-inbox" className="order-2/);
  assert.match(source, /data-skeleton-section="notification-preferences" className="order-3/);
  assert.match(source, /data-skeleton-section="notification-guide" className="order-4/);
  assert.doesNotMatch(source, /<(?:button|input|select|textarea|a)(?:\s|>)/i);
});

test("learner statistic cards share the branded header and skeleton layout across learner pages", async () => {
  const [card, subjects, main, badges] = await Promise.all([
    readFile(`${root}/components/ui/learner-stat-card.tsx`, "utf8"),
    readFile(`${root}/components/ui/study-page-skeletons.tsx`, "utf8"),
    readFile(`${root}/components/ui/main-page-skeletons.tsx`, "utf8"),
    readFile(`${root}/components/badges/badges-page-skeleton.tsx`, "utf8"),
  ]);
  assert.match(card, /export function LearnerStatCard/);
  assert.match(card, /export function LearnerStatCardSkeleton/);
  assert.match(card, /data-stat-header/);
  assert.match(card, /data-stat-value/);
  assert.match(card, /min-h-32 p-3 sm:min-h-36 sm:p-4/);
  assert.match(subjects, /LearnerStatCardSkeleton/);
  assert.match(main, /LearnerStatCardSkeleton/);
  assert.match(badges, /LearnerStatCardSkeleton/);
  assert.match(badges, /auto-rows-fr grid-cols-2.*xl:grid-cols-4/);
});

test("Badges skeleton follows fixed statistics and collection hierarchy with loaded breakpoints", async () => {
  const source = await readFile(`${root}/components/badges/badges-page-skeleton.tsx`, "utf8");
  assertSectionOrder(source, "BadgesPageSkeleton", ["hero", "statistics", "collection-progress", "rarity", "filters", "badge-grid"]);
  assert.match(source, /min-\[380px\]:grid-cols-2/);
  assert.match(source, /xl:grid-cols-4/);
  assert.match(source, /min-\[360px\]:grid-cols-2/);
  assert.match(source, /data-skeleton-stat=/);
  assert.equal((source.match(/data-skeleton-stat=/g) ?? []).length, 4);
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

test("Notifications route uses the shared cursor-pagination skeleton geometry", async () => {
  const [route, page, main] = await Promise.all([
    readFile(`${root}/app/(authenticated)/notifications/loading.tsx`, "utf8"),
    readFile(`${root}/components/ui/page-loading-skeleton.tsx`, "utf8"),
    readFile(`${root}/components/ui/main-page-skeletons.tsx`, "utf8"),
  ]);
  assert.match(route, /variant="notifications"/);
  assert.match(page, /case "notifications"/);
  assert.match(page, /NotificationsSkeleton/);
  assert.match(main, /MainPageHeroSkeleton variant="notifications"/);
  assert.match(main, /data-skeleton-section="notification-inbox"/);
  assert.match(main, /data-skeleton-section="notification-guide"/);
  assert.match(main, /LearnerPaginationSkeleton/);
  assert.match(main, /\[0,1,2,3,4,5\]/);
  assert.match(main, /lg:grid-rows-\[repeat\(4,minmax\(min-content,1fr\)\)\]/);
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

test("Subject Detail folder overview uses an honest initial fallback and scopes retained data", async () => {
  const source = await readFile(`${root}/components/subjects/folder-overview.tsx`, "utf8");
  assert.match(source, /isCollectionScopeLoaded/);
  assert.match(source, /loadedScope/);
  assert.match(source, /UnknownCollectionPlaceholder/);
  assert.match(source, /setLoadError\(""\);\s+setLoadErrorScope\(null\);/);
  assert.doesNotMatch(source, /\[0,\s*1,\s*2\]\.map\(item => <FolderCardSkeleton/);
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

test("nested study skeletons mirror their route content order without inventing collections", async () => {
  const source = await readFile(`${root}/components/ui/study-page-skeletons.tsx`, "utf8");
  assertSectionOrder(source, "SubjectDetailSkeleton", ["breadcrumb", "hero", "tabs", "topic-folders", "topics"]);
  assert.doesNotMatch(source.match(/function StudyHero[\s\S]*?function Breadcrumb/)?.[0] ?? "", /overview|progressbar|rounded-xl bg-\[#FFE8EF\]/);
  assertSectionOrder(source, "SubjectFolderDetailSkeleton", ["breadcrumb", "hero", "subject-controls", "subjects"]);
  assertSectionOrder(source, "TopicFolderDetailSkeleton", ["breadcrumb", "hero", "topic-actions", "topics"]);
  assertSectionOrder(source, "TopicDetailSkeleton", ["breadcrumb", "hero", "flashcard-controls", "flashcards"]);
  assert.match(source, /function FlashcardStudioListSkeleton[\s\S]*?data-skeleton-flashcard[\s\S]*?bg-secondary-surface/);
  assert.match(source, /data-skeleton-section="flashcards"[\s\S]*?FlashcardStudioListSkeleton/);
  assert.match(source, /UnknownCollectionPlaceholder/);
  assert.doesNotMatch(source, /\[0,\s*1,\s*2,\s*3,\s*4,\s*5\]/);
});

test("Review Setup skeleton follows the five independent configuration cards", async () => {
  const source = await readFile(`${root}/components/ui/study-page-skeletons.tsx`, "utf8");
  assertSectionOrder(source, "ReviewSetupSkeleton", ["breadcrumb", "hero", "review-filter", "scope", "quiz-modes", "summary", "scope-mastery"]);
  assert.match(source, /QUIZ_MODES\.map/);
  assert.match(source, /data-skeleton-scope(?:\s|>)/);
  assert.match(source, /data-skeleton-filter(?:\s|>)/);
  assert.doesNotMatch(source, /aria-checked|role="radio"|<button|<input|<select/);
});

test("Quiz Session skeleton mirrors the responsive feedback panel and representative answer rows", async () => {
  const source = await readFile(`${root}/components/ui/study-page-skeletons.tsx`, "utf8");
  assertSectionOrder(source, "QuizSessionSkeleton", ["session-nav", "session-hero", "question-progress", "adaptive-quiz-card", "question"]);
  const quiz = source.slice(source.indexOf("export function QuizSessionSkeleton"), source.indexOf("const finishGridClass"));
  assert.match(quiz, /grid-cols-1 items-stretch gap-4 .*lg:grid-cols-12/);
  assert.match(quiz, /<aside className="order-2 [^"]*lg:col-span-4/);
  assert.match(quiz, /data-skeleton-section="question"[^>]*className="order-1 [^"]*lg:col-span-8/);
  assert.match(quiz, /min-h-36 grid-cols-\[40%_60%\][^"]*md:min-h-48/);
  assert.match(quiz, /min-h-\[52px\][^"]*md:min-h-14/);
  assert.match(quiz, /size-7 shrink-0 rounded-full md:size-8/);
  assert.doesNotMatch(quiz, /role="radio"|<button|<input|<select/);
});

test("inline completion skeleton uses saved answered-question count instead of a fixed recent list", async () => {
  const [source, session] = await Promise.all([
    readFile(`${root}/components/ui/study-page-skeletons.tsx`, "utf8"),
    readFile(`${root}/components/review/quiz-session.tsx`, "utf8"),
  ]);
  assertSectionOrder(source, "QuizCompletionSkeleton", ["completion-hero", "results", "performance", "recent-questions", "next-actions"]);
  assert.match(source, /knownQuestionCount/);
  assert.match(session, /variant="finish"\s+knownQuestionCount=\{questions\.filter\(\(question\) => Boolean\(results\[question\.index\]\)\)\.length\}/);
  assert.doesNotMatch(source, /\[0,\s*1,\s*2,\s*3,\s*4\]\.map/);
});
