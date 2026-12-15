export const reviewWorkspace = "min-w-0 space-y-5 p-4 pb-24 md:space-y-6 md:p-5 md:pb-24 lg:space-y-8 lg:p-6 lg:pb-8";
export const reviewSetupCard = "min-w-0 rounded-2xl bg-surface p-4 md:rounded-[20px] md:p-5 lg:rounded-3xl lg:p-6";
export const reviewCard = "min-w-0 rounded-2xl bg-surface p-4 md:rounded-[20px] @[40rem]/review:p-6 lg:rounded-3xl @[60rem]/review:p-8";
export const reviewSpacing = {
  panel: "p-4 @[40rem]/review:p-5 @[60rem]/review:p-6",
  heading: "mt-4 @[40rem]/review:mt-5 @[60rem]/review:mt-6",
  groups: "gap-4 @[40rem]/review:gap-5 @[60rem]/review:gap-6",
  stack: "space-y-4 @[40rem]/review:space-y-5 @[60rem]/review:space-y-6",
  insetTop: "pt-4 @[40rem]/review:pt-5 @[60rem]/review:pt-6",
  answers: "space-y-3 @[60rem]/review:space-y-4",
  choice: "min-h-[52px] gap-3 px-4 py-3 md:min-h-14",
  buttons: "gap-3",
  primary: "min-h-12!",
  sessionActions: "flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between",
  sessionPrimary: "w-full sm:w-52",
  automatic: "grid min-w-0 gap-4 @[39rem]:grid-cols-2 @[39rem]:gap-6 rounded-xl bg-background px-4 py-3",
  nextLinks: "grid gap-3 border-t border-border @[35rem]:grid-cols-3",
};
export const reviewHeading = "text-lg font-semibold tracking-tight text-foreground sm:text-xl";
export const reviewAction = "min-h-11 motion-safe:transition-[box-shadow,scale,background-color] motion-safe:active:scale-[.98] hover:shadow-[0_4px_10px_rgba(111,58,79,.10)]";
export const reviewFocus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2";
export const practiceGrid = `grid min-w-0 ${reviewSpacing.groups} @[38rem]:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]`;
export const setupBand = "grid min-w-0 gap-4 @[54rem]:grid-cols-12 @[54rem]:gap-6";
export const filterGrid = "grid min-w-0 gap-3 @[40rem]/review:gap-4 @[60rem]/review:gap-5";
export const modeGrid = `${filterGrid} @[22rem]/review:grid-cols-2 @[54rem]/review:grid-cols-4`;
export const scopeGrid = `${filterGrid} @[24rem]/scope:grid-cols-3`;
export const setupChoiceGeometry = {
  base: "flex h-full min-w-0 gap-3 rounded-2xl p-4 @[40rem]/review:gap-4 @[40rem]/review:p-5 @[60rem]/review:gap-5 @[60rem]/review:rounded-[20px] @[60rem]/review:p-6",
  filter: "min-h-20 items-center @[40rem]/review:min-h-[88px] @[60rem]/review:min-h-24",
  scope: "min-h-[76px] items-center @[24rem]/scope:min-h-36 @[24rem]/scope:flex-col @[24rem]/scope:items-start @[60rem]/review:@[24rem]/scope:min-h-40",
  mode: "min-h-[180px] flex-col items-start @[40rem]/review:min-h-[200px] @[60rem]/review:min-h-[220px]",
  icon: "size-6 shrink-0 @[40rem]/review:size-7 @[60rem]/review:size-8",
  copy: "flex min-w-0 flex-1 flex-col gap-2",
};
export const libraryGrid = "grid min-w-0 gap-3 @[27rem]/scope:grid-cols-2";
export const libraryTrigger = "flex min-h-11 w-full min-w-0 items-center gap-2 rounded-xl bg-background px-3 py-2";
const setupSummaryGap = "gap-4 @[40rem]/review:gap-5 @[60rem]/review:gap-6";
export const setupSummaryGrid = `grid min-w-0 ${setupSummaryGap} @[38rem]/summary:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]`;
export const setupSummaryFooter = `flex min-w-0 flex-col border-t border-border pt-4 @[40rem]/review:pt-5 @[60rem]/review:pt-6 @[35rem]/summary:flex-row @[35rem]/summary:items-center @[35rem]/summary:justify-between ${setupSummaryGap}`;
export const setupSummaryGeometry = {
  card: `@container/summary grid min-w-0 rounded-2xl bg-surface p-4 @[40rem]/review:rounded-[20px] @[40rem]/review:p-5 @[60rem]/review:rounded-3xl @[60rem]/review:p-6 ${setupSummaryGap}`,
  eligiblePanel: "flex min-h-32 min-w-0 flex-col justify-center gap-3 rounded-2xl bg-secondary-surface p-4 @[17rem]/summary:flex-row @[17rem]/summary:items-center @[17rem]/summary:justify-between @[40rem]/review:min-h-[200px] @[40rem]/review:p-5 @[60rem]/review:min-h-60 @[60rem]/review:rounded-[20px] @[60rem]/review:p-6 @[38rem]/summary:flex-col @[38rem]/summary:items-start",
  eligibleMeasure: "grid min-w-0 gap-2 @[38rem]/summary:contents",
  eligibleCount: "text-[40px] leading-none @[40rem]/review:text-5xl @[60rem]/review:text-[64px]",
  eligibleMode: "min-w-0 text-sm leading-5 font-medium text-foreground [overflow-wrap:anywhere]",
  details: `@container/summary-details grid min-w-0 content-start ${setupSummaryGap}`,
  metadata: "grid min-w-0 gap-x-6 gap-y-4 @[23rem]/summary-details:grid-cols-2",
  field: "grid min-w-0 content-start gap-1.5 [overflow-wrap:anywhere] @[40rem]/review:gap-2",
  fieldValue: "text-sm leading-normal font-medium @[40rem]/review:text-[15px] @[60rem]/review:text-base",
  mastery: "grid min-w-0 gap-3 border-t border-border pt-4 @[40rem]/review:pt-5 @[60rem]/review:pt-6",
  indicators: "grid min-w-0 gap-x-4 gap-y-3 @[18rem]/summary-details:grid-cols-2 @[44rem]/summary-details:grid-cols-4",
  indicator: "flex min-w-0 items-center gap-2.5",
  indicatorIcon: "inline-flex size-8 shrink-0 items-center justify-center rounded-full @[60rem]/review:size-9",
  indicatorCopy: "grid min-w-0 gap-0.5 [overflow-wrap:anywhere]",
  action: "min-h-12 w-full shrink-0 @[35rem]/summary:w-auto",
};
export const quizMetadata = "flex min-w-0 flex-col gap-x-4 gap-y-3 border-b border-border pb-4 text-xs @[39rem]:flex-row @[39rem]:flex-wrap @[39rem]:items-center @[39rem]:justify-between";
export const quizMetadataGroup = "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2";
export const quizProgressTrack = "h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-secondary-surface @[23rem]:w-20 @[39rem]:w-24 @[52rem]:w-32";
export const proposedAnswerPanel = `${reviewSpacing.heading} ${reviewSpacing.panel} min-w-0 space-y-2 rounded-2xl bg-background`;
export const truthTrack = "grid min-w-0 grid-cols-2 gap-1 rounded-2xl bg-background p-1";
export const truthSegment = "flex min-h-14 min-w-0 items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold @[39rem]:min-h-[60px]";
export const completionScore = {
  card: `@container/results ${reviewCard}`,
  header: "flex flex-wrap items-center justify-between gap-2",
  grid: "grid min-w-0 items-center gap-6 @[40rem]/results:grid-cols-[minmax(0,7fr)_minmax(0,13fr)] @[60rem]/review:gap-8",
  accuracy: "min-w-0 text-center",
  donut: "mx-auto h-40 w-full max-w-64",
  mastery: "text-xl font-semibold leading-snug tracking-tight tabular-nums text-foreground [overflow-wrap:anywhere] @[40rem]/review:text-2xl @[60rem]/review:text-[28px]",
  attempts: "grid min-w-0 items-stretch gap-3 @[14rem]/results:grid-cols-2 @[40rem]/review:gap-4 @[60rem]/review:gap-5",
  attemptCard: `flex min-w-0 flex-col gap-3 rounded-2xl ${reviewSpacing.panel}`,
  attemptLabel: "flex min-w-0 items-start gap-2 text-sm font-semibold leading-5 [overflow-wrap:anywhere]",
  attemptCount: "mt-auto text-[28px] leading-none font-semibold tabular-nums [overflow-wrap:anywhere] @[40rem]/review:text-4xl @[60rem]/review:text-[40px]",
  metadata: `${reviewSpacing.heading} ${reviewSpacing.insetTop} flex flex-wrap gap-x-5 gap-y-2 border-t border-border text-sm text-muted`,
};
export const performanceGrid = `grid min-w-0 ${reviewSpacing.groups} @[39rem]:grid-cols-3`;
export const reviewAttemptList = "min-w-0 max-h-[min(360px,55dvh)] overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable] md:max-h-[min(420px,60dvh)] lg:max-h-[min(480px,65dvh)] lg:[scrollbar-width:thin] lg:[scrollbar-color:var(--primary)_transparent]";
export const attemptRow = "flex min-h-16 w-full min-w-0 items-center gap-2 rounded-lg px-1 py-3 text-left sm:gap-3 sm:px-2 @[40rem]/review:py-4";
export const queueFilterStrip = "flex min-w-0 flex-nowrap gap-3 p-1";
export const queueGroupRow = "flex min-h-14 min-w-0 items-center gap-2 rounded-lg px-1 py-4 sm:gap-3";
export const quizFeedbackLayout = "grid min-h-36 min-w-0 grid-cols-[40%_60%] rounded-xl md:min-h-48 md:rounded-2xl";
