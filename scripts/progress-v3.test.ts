import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { compile } from "tailwindcss";
import { rankChallengingCards } from "../lib/progress/challenging-cards";
import { filterProgressTopics, progressEditorial, progressPageSize } from "../components/progress/progress-layout";
import { paginationWindow } from "../components/ui/pagination-window";

test("practice eligibility applies before ranking and returns up to two cards", () => {
  const row = (_id: string, total: number, wrong: number, latestAt = 0, latestId = "") => ({ _id, total, wrong, latestAt, latestId });
  const perfect = row("perfect", 9, 0);
  const single = row("single", 1, 1);
  const eligible = row("eligible", 2, 1);
  assert.deepEqual(rankChallengingCards([perfect, single]), []);
  assert.deepEqual(rankChallengingCards([perfect, single, eligible]), [eligible]);
  assert.deepEqual(rankChallengingCards([eligible, row("many", 3, 1), row("wrong", 2, 2)]).map(item => item._id), ["wrong", "many"]);
  assert.deepEqual(rankChallengingCards([row("older", 2, 1, 1, "z"), row("a", 2, 1, 2, "a"), row("b", 2, 1, 2, "b")]).map(item => item._id), ["b", "a"]);
});

test("topic filtering retains source order and the requested collections use their own limits", () => {
  const topics = Array.from({ length: 15 }, (_, index) => ({ id: index, subjectId: index % 2 ? "a" : "b" }));
  const filtered = filterProgressTopics(topics, "b");
  assert.deepEqual(filtered.map(topic => topic.id), [0, 2, 4, 6, 8, 10, 12, 14]);
  assert.deepEqual(filterProgressTopics(topics, "missing"), []);
  assert.deepEqual(filterProgressTopics(topics, "all"), topics);
  assert.deepEqual(paginationWindow(filtered.length, progressPageSize.topics, 3), { page: 2, pageCount: 2, start: 6, end: 8 });
  assert.deepEqual(paginationWindow(9, progressPageSize.subjects, 2), { page: 2, pageCount: 2, start: 5, end: 9 });
  assert.equal(paginationWindow(5, progressPageSize.subjects, 2).pageCount, 1);
});

test("Progress route keeps owned analytics and the existing recent-history limit", async () => {
  const [route, analytics, service] = await Promise.all([
    Promise.all([readFile("app/(authenticated)/progress/page.tsx", "utf8"), readFile("lib/progress/dashboard.ts", "utf8")]).then(files => files.join("\n")),
    readFile("lib/progress/analytics.ts", "utf8"),
    readFile("lib/quiz/service.ts", "utf8"),
  ]);
  assert.match(route, /if \(!user\) redirect\("\/login"\)/);
  assert.match(route, /loadProgressSessionAnalytics\(userId, timezone, todayKey\)/);
  assert.match(route, /rankChallengingCards/);
  assert.doesNotMatch(route, /FeaturedBadgesStream|currentConsecutiveDayStreak/);
  assert.match(route, /includeReviewDays: false/);
  assert.match(service, /options.includeReviewDays !== false && \{ days:/);
  assert.match(route, /denominator \? Math.round\(\(numerator \/ denominator\) \* 100\) : null/);
  assert.match(analytics, /recentSessions: ordered.slice\(0, 5\)/);
});

test("both tabsets start on the first tab and only a subject-filter change resets the topic page", async () => {
  const collections = await readFile("components/progress/progress-collections.tsx", "utf8");
  assert.match(collections, /const \[active, setActive\] = useState\(0\)/);
  assert.match(collections, /tabs=\{\["Subjects", "Topics"\]\}/);
  assert.match(collections, /tabs=\{\["Needs Practice", "Recent Sessions"\]\}/);
  assert.match(collections, /role="tab"[\s\S]*?aria-controls=\{panelId\(index\)\}[\s\S]*?role="tabpanel"[\s\S]*?hidden=\{active !== index\}/);
  assert.match(collections, /page=\{subjectPage\} onPageChange=\{setSubjectPage\}/);
  assert.match(collections, /page=\{topicPage\} onPageChange=\{setTopicPage\}/);
  assert.match(collections, /function changeSubject\(value: string\) \{\s*setSubjectFilter\(value\);\s*setTopicPage\(1\);\s*\}/);
  assert.ok(collections.includes('href={"/subjects/" + subject.id}'));
  assert.ok(collections.includes('href={"/subjects/" + topic.subjectId + "/topics/" + topic.id}'));
});

test("Progress skeleton shares the journal geometry without obsolete stats or badge placeholders", async () => {
  const [dashboard, skeletal] = await Promise.all([
    readFile("components/progress/progress-dashboard.tsx", "utf8"),
    readFile("components/ui/main-page-skeletons.tsx", "utf8"),
  ]);
  const progress = skeletal.slice(skeletal.indexOf("export function ProgressSkeleton"), skeletal.indexOf("export function SettingsSkeleton"));
  assert.match(progress, /progressWorkspace[\s\S]*?p\.band[\s\S]*?p\.overview[\s\S]*?p\.activity/);
  assert.match(progress, /p\.plot[\s\S]*?<LearnerPaginationSkeleton editorial/);
  assert.doesNotMatch(progress, /StatCard|featured-badge/);
  assert.match(dashboard, /watchDashboardArtwork[\s\S]*?\{ready &&/);
  assert.match(dashboard, /StaggerItem index=\{index\} revealOnFocus preserveShownOnReconfigure/);
});

test("lifetime totals and requirement availability do not depend on the selected study period", async () => {
  const analytics = await readFile("components/progress/progress-analytics.tsx", "utf8");
  const lifetime = analytics.slice(analytics.indexOf("function LifetimeStatistics"), analytics.indexOf("export function OverallMastery"));
  assert.match(lifetime, /<details className=/);
  assert.doesNotMatch(lifetime, /\bopen=|setRange|buildStudyActivity/);
  assert.match(lifetime, /summary\.totalReviews[\s\S]*?summary\.sessions/);
  assert.match(analytics, /hasRequirements = available && totalRequirements > 0/);
  assert.match(analytics, /summary\.accuracy === null \? "—" : summary\.accuracy \+ "%"/);
  assert.match(analytics, /data\.length > 0/);
  assert.match(analytics, /totals\.attempts === 0 && totals\.sessions === 0/);
});

test("editorial subject rows switch from four desktop statistics directly to mobile metadata and one mastery track", async () => {
  const [collections, layout] = await Promise.all([
    readFile("components/progress/progress-collections.tsx", "utf8"),
    readFile("components/progress/progress-layout.ts", "utf8"),
  ]);
  const subject = collections.slice(collections.indexOf("function SubjectDetails"), collections.indexOf("function TopicDetails"));
  const topic = collections.slice(collections.indexOf("function TopicDetails"), collections.indexOf("function EmptyState"));
  assert.match(subject, /editorial\.inlineMetadata[\s\S]*?flashcards · [^\n]* reviewed · [^\n]* mastered/);
  assert.match(subject, /editorial\.desktopStats[\s\S]*?label="Flashcards"[\s\S]*?label="Reviewed"[\s\S]*?label="Mastered"[\s\S]*?label="Accuracy"/);
  assert.match(subject, /<RequirementMetric row=\{subject\} accuracy=\{subject\.accuracy\} \/>[\s\S]*?Open subject/);
  assert.match(topic, /<RequirementMetric row=\{topic\} \/>[\s\S]*?Open topic/);
  assert.doesNotMatch(topic, /accuracy/i);
  assert.match(progressEditorial.desktopStats, /^hidden .*@\[43rem\]\/progress-card:grid @\[43rem\]\/progress-card:grid-cols-4$/);
  assert.match(progressEditorial.inlineMetadata, /@\[43rem\]\/progress-card:hidden$/);
  assert.doesNotMatch(progressEditorial.desktopStats, /grid-cols-2/);
  assert.match(layout, /splitRow:[^\n]*minmax\(0,7fr\)_minmax\(0,3fr\)/);
  assert.match(collections, /value === null \? "—" : value \+ "%"/);
  assert.match(collections, /value !== null && <MasteryProgressBar/);
});

test("practice and sessions use flat lists with scoped blush panels and the existing destinations", async () => {
  const [collections, layout] = await Promise.all([
    readFile("components/progress/progress-collections.tsx", "utf8"),
    readFile("components/progress/progress-layout.ts", "utf8"),
  ]);
  assert.match(layout, /practice:[^\n]*items-stretch[^\n]*minmax\(0,3fr\)_minmax\(0,2fr\)/);
  assert.match(collections, /\{card.question\}[\s\S]*?\{card.subject\}[\s\S]*?\{card.wrong\}\/\{card.total\}[\s\S]*?\{card.wrongRate\}% incorrect/);
  assert.equal((collections.match(/View all subjects/g) ?? []).length, 1);
  assert.doesNotMatch(collections, />View subjects</);
  const sessions = collections.slice(collections.indexOf("function RecentSessions"), collections.indexOf("export function StudyInsights"));
  assert.match(sessions, /editorial\.sessionAccuracy[\s\S]*?Session accuracy[\s\S]*?session\.accuracy[\s\S]*?\{session.correct\}\/\{session.answered\}/);
  assert.match(sessions, /variant: empty \? "primary" : "outline"[\s\S]*?href="\/review"/);
});

test("loaded and skeleton lower cards share their editorial geometry", async () => {
  const [collections, skeleton] = await Promise.all([
    readFile("components/progress/progress-collections.tsx", "utf8"),
    readFile("components/ui/main-page-skeletons.tsx", "utf8"),
  ]);
  for (const part of ["header", "desktopStats", "inlineMetadata", "splitRow", "masteryPanel", "metricDivider", "practiceRow", "revisit", "sessionAccuracy"]) {
    assert.ok(collections.includes("editorial." + part), part + " is used by loaded content");
    assert.ok(skeleton.includes("editorial." + part), part + " is used by loading content");
  }
});

test("editorial row interactions change text and chevrons while preserving the row surface", async () => {
  const { rowLink, rowText, rowChevron } = progressEditorial;
  assert.doesNotMatch(rowLink, /(?:bg-|shadow|scale-|translate-)/);
  assert.match(rowLink, /\[--progress-row-hover:#B83D65\] \[--progress-row-pressed:#A33156\]/);
  assert.match(rowLink, /focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-\(color:--progress-row-hover\)/);
  assert.match(rowText, /\[@media\(hover:hover\)_and_\(pointer:fine\)\]:group-\[:hover:not\(:active\)\]\/editorial-row:text-\(color:--progress-row-hover\)/);
  assert.match(rowText, /group-active\/editorial-row:text-\(color:--progress-row-pressed\)/);
  assert.match(rowChevron, /\btext-primary\b/);
  assert.match(rowChevron, /group-active\/editorial-row:text-primary-active/);
  assert.match(rowChevron, /motion-safe:\[@media\(hover:hover\)_and_\(pointer:fine\)\]:group-hover\/editorial-row:translate-x-\[4px\]/);
  assert.match(rowChevron, /motion-safe:\[@media\(hover:hover\)_and_\(pointer:fine\)\]:\[transition-duration:150ms,180ms\]/);

  const utilities = await compile("@tailwind utilities;");
  const css = utilities.build([rowLink, rowText, rowChevron].join(" ").split(" "));
  assert.match(css, /outline-color: var\(--progress-row-hover\)/);
  assert.match(css, /color: var\(--progress-row-pressed\)/);
  assert.match(css, /:hover:not\(:active\)/);
  assert.match(css, /translate: var\(--tw-translate-x\) var\(--tw-translate-y\)/);
  assert.match(css, /transition-duration: 150ms,180ms/);

  const source = await readFile("components/progress/progress-collections.tsx", "utf8");
  assert.equal((source.match(/className=\{editorial\.(?:splitRow|practiceRow|revisitRow) \+ rowLink\}/g) ?? []).length, 4);
  assert.match(source, /editorial\.navigation \+ " " \+ editorial\.rowText/);
  assert.equal((source.match(/<ChevronRight className=\{editorial\.rowChevron\}/g) ?? []).length, 2);
});

test("the hero and upper analytics keep their original panel path and chart geometry", async () => {
  const [dashboard, skeleton, layout] = await Promise.all([
    readFile("components/progress/progress-dashboard.tsx", "utf8"),
    readFile("components/ui/main-page-skeletons.tsx", "utf8"),
    readFile("components/progress/progress-layout.ts", "utf8"),
  ]);
  assert.match(dashboard, /surface = layout.card/);
  assert.match(dashboard, /<Panel id="learning-overview" index=\{0\} className=\{layout.overview\}>/);
  assert.match(dashboard, /<Panel id="study-activity" index=\{1\} className=\{layout.activity\}>/);
  assert.equal((dashboard.match(/surface=\{progressEditorial.card\}/g) ?? []).length, 2);
  assert.match(skeleton, /<MainPageHeroSkeleton variant="progress" \/>[\s\S]*?p\.overview \+ " " \+ p\.card[\s\S]*?p\.activity \+ " " \+ p\.card[\s\S]*?p\.plot/);
  assert.match(layout, /plot: "h-\[252px\][^"\n]+h-\[292px\][^"\n]+h-\[316px\]"/);
});
