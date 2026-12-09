export const progressWorkspace = "grid min-w-0 gap-4 p-4 @[40rem]/progress:gap-5 @[40rem]/progress:p-6 @[58rem]/progress:gap-6 @[58rem]/progress:p-7";
const sectionGap = "gap-4 @[40rem]/progress:gap-5 @[58rem]/progress:gap-6";

export const progressLayout = {
  band: `grid min-w-0 items-stretch @[58rem]/progress:grid-cols-12 ${sectionGap}`,
  overview: "min-w-0 @[58rem]/progress:col-span-4",
  activity: "min-w-0 @[58rem]/progress:col-span-8",
  card: `@container/progress-card grid min-w-0 content-start rounded-2xl bg-surface p-4 @[40rem]/progress:rounded-[20px] @[40rem]/progress:p-6 @[58rem]/progress:rounded-3xl ${sectionGap}`,
  heading: "text-lg font-semibold tracking-tight text-foreground @[40rem]/progress:text-xl",
  copy: "text-sm leading-[1.6] text-muted [overflow-wrap:anywhere]",
  title: "text-base font-semibold leading-snug text-foreground [overflow-wrap:anywhere]",
  header: "flex min-w-0 flex-wrap items-start justify-between gap-4",
  metricPair: "grid min-w-0 gap-3 @[14.5rem]/progress-card:grid-cols-2 @[40rem]/progress:gap-4",
  metricValue: "text-[32px] leading-none font-semibold tracking-tight text-foreground tabular-nums [overflow-wrap:anywhere] @[40rem]/progress:text-[36px] @[58rem]/progress:text-[40px]",
  divider: "border-t border-border pt-4 @[40rem]/progress:pt-5 @[58rem]/progress:pt-6",
  donutGroup: "grid min-w-0 items-center gap-4 text-center @[32rem]/progress-card:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] @[32rem]/progress-card:text-left",
  donut: "relative mx-auto aspect-square w-full max-w-52 @[40rem]/progress:max-w-60",
  disclosure: "min-h-11 rounded-xl bg-background px-4 py-2 text-sm font-semibold text-foreground",
  periods: "grid w-full grid-cols-3 gap-1 rounded-2xl bg-background p-1 @[34rem]/progress-card:w-auto",
  period: "min-h-11 min-w-0 rounded-xl px-2 py-1 text-sm font-semibold",
  plot: "h-[252px] min-w-0 @[40rem]/progress:h-[292px] @[58rem]/progress:h-[316px]",
  legend: "flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs leading-5 text-muted",
};

const rowSpacing = "py-5 @[58rem]/progress:py-6";
const analyticsPanel = "min-w-0 rounded-2xl bg-secondary-surface p-5 @[40rem]/progress:p-6 @[58rem]/progress:rounded-[20px]";
const inlineMetadata = "text-sm leading-[1.6] text-muted [overflow-wrap:anywhere] @[43rem]/progress-card:hidden";
const desktopStats = "hidden min-w-0 gap-6 @[43rem]/progress-card:grid @[43rem]/progress-card:grid-cols-4";

export const progressEditorial = {
  card: "@container/progress-card grid min-w-0 content-start gap-6 rounded-2xl bg-surface p-4 @[40rem]/progress:rounded-[20px] @[40rem]/progress:p-6 @[58rem]/progress:gap-8 @[58rem]/progress:rounded-3xl @[58rem]/progress:p-8",
  header: "flex min-w-0 flex-col gap-4 @[43rem]/progress-card:flex-row @[43rem]/progress-card:items-start @[43rem]/progress-card:justify-between",
  tabs: "grid w-full min-w-0 grid-cols-2 gap-1 self-start rounded-2xl bg-background p-1 @[43rem]/progress-card:w-auto",
  tab: "min-h-11 min-w-0 rounded-xl px-2 py-2 text-sm leading-tight font-semibold @[23rem]/progress-card:px-4",
  collection: "grid min-w-0 gap-6",
  list: "min-w-0 divide-y divide-border",
  splitRow: `grid min-w-0 items-center gap-x-5 gap-y-5 @[40rem]/progress:gap-x-6 @[43rem]/progress-card:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] @[58rem]/progress:gap-x-8 ${rowSpacing}`,
  entry: "grid min-w-0 content-center gap-2",
  entryName: "text-xl font-semibold leading-snug text-foreground [overflow-wrap:anywhere]",
  inlineMetadata,
  desktopStats,
  topicStats: "hidden min-w-0 flex-wrap gap-6 @[43rem]/progress-card:flex",
  stat: "grid min-w-0 content-start gap-2",
  statValue: "text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums [overflow-wrap:anywhere]",
  masteryPanel: `${analyticsPanel} grid min-w-0 content-center gap-y-4 @[43rem]/progress-card:col-start-2 @[43rem]/progress-card:row-span-2 @[43rem]/progress-card:row-start-1 @[43rem]/progress-card:self-stretch @[58rem]/progress:gap-y-6`,
  masteryPair: "grid-cols-2 gap-x-4 @[43rem]/progress-card:grid-cols-1 @[58rem]/progress:gap-x-6",
  metricDivider: "min-w-0 border-l border-border pl-4 @[43rem]/progress-card:hidden @[58rem]/progress:pl-6",
  masteryValue: "text-[28px] leading-none font-semibold tracking-tight text-foreground tabular-nums @[43rem]/progress-card:text-4xl",
  track: "h-1.5 w-full overflow-hidden rounded-full bg-surface @[40rem]/progress:h-2",
  rowLink: "group/editorial-row rounded-xl [--progress-row-hover:#B83D65] [--progress-row-pressed:#A33156] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(color:--progress-row-hover)",
  rowText: "text-foreground [@media(hover:hover)_and_(pointer:fine)]:group-[:hover:not(:active)]/editorial-row:text-(color:--progress-row-hover) group-active/editorial-row:text-(color:--progress-row-pressed) motion-safe:[@media(hover:hover)_and_(pointer:fine)]:transition-[color] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:duration-150 ease-out",
  rowChevron: "size-4 shrink-0 text-primary [@media(hover:hover)_and_(pointer:fine)]:group-hover/editorial-row:text-primary-active group-active/editorial-row:text-primary-active motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-hover/editorial-row:translate-x-[4px] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:transition-[color,translate] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:[transition-duration:150ms,180ms] ease-out",
  navigation: "flex min-h-11 min-w-0 flex-wrap items-center gap-2 text-sm font-semibold text-foreground",
  splitNavigation: "@[43rem]/progress-card:col-start-1 @[43rem]/progress-card:row-start-2",
  practice: "grid min-w-0 items-stretch gap-6 @[49rem]/progress-card:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @[58rem]/progress:gap-8",
  practiceColumn: "grid min-w-0 content-start gap-4",
  groupHeading: "text-base font-semibold leading-snug text-foreground [overflow-wrap:anywhere] @[43rem]/progress-card:text-lg",
  practiceRow: `grid min-w-0 gap-4 @[40rem]/progress:gap-5 @[58rem]/progress:gap-6 ${rowSpacing}`,
  question: "text-base font-semibold leading-snug text-foreground [overflow-wrap:anywhere] @[43rem]/progress-card:text-lg",
  practiceMetrics: "flex min-w-0 flex-wrap items-baseline gap-x-5 gap-y-2",
  incorrectCount: "text-2xl leading-none font-semibold tracking-tight tabular-nums text-foreground @[43rem]/progress-card:text-[26px]",
  revisit: `${analyticsPanel} flex min-w-0 flex-col gap-5 @[40rem]/progress:gap-6`,
  revisitList: "grid min-w-0 gap-5 @[40rem]/progress:gap-6",
  revisitRow: "grid min-h-11 min-w-0 content-center gap-2",
  sessionAccuracy: "grid min-w-0 content-center gap-2 rounded-2xl bg-secondary-surface p-4 @[40rem]/progress:p-5",
  sessionValue: "text-[28px] leading-none font-semibold tracking-tight text-foreground tabular-nums @[43rem]/progress-card:text-[32px]",
  footer: "flex min-w-0 flex-wrap items-center gap-3",
};

export const progressFocus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2";
export const progressPageSize = { subjects: 5, topics: 6 } as const;

export function filterProgressTopics<T extends { subjectId: string }>(topics: T[], subjectId: string) {
  return subjectId === "all" ? topics : topics.filter((topic) => topic.subjectId === subjectId);
}
