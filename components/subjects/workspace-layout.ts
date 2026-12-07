export const workspaceClass = "min-w-0 space-y-5 p-4 pb-24 sm:space-y-6 sm:p-6 xl:p-7";
const materialGrid = "grid w-full grid-cols-1 gap-3 @[34rem]:grid-cols-2 @[34rem]:gap-5 @[56rem]:grid-cols-3 @[56rem]:gap-6 @[69rem]:grid-cols-4";
const adaptiveMaterialGrid = "grid w-full grid-cols-1 gap-3 @[22rem]:grid-cols-2 @[34rem]:gap-5 @[56rem]:grid-cols-3 @[56rem]:gap-6 @[69rem]:grid-cols-4";
export const collectionGrid = {
  folders: adaptiveMaterialGrid,
  subjects: materialGrid,
  topics: adaptiveMaterialGrid,
};
export const materialCard = {
  shell: "h-full min-w-0 min-h-[19.5rem] rounded-2xl @[34rem]:min-h-[21.875rem] @[34rem]:rounded-3xl @[56rem]:min-h-[23.75rem]",
  surface: "flex flex-col bg-surface p-4 @[34rem]:p-5 @[56rem]:p-6",
  title: "[overflow-wrap:anywhere] text-xl font-semibold leading-[1.3] tracking-[-0.015em] text-foreground @[34rem]:text-[1.375rem] @[56rem]:text-[1.4375rem]",
  subjectHeader: "flex items-start justify-between gap-2",
  subjectIcon: "size-12 shrink-0 rounded-full @[34rem]:size-13",
  subjectContent: "mt-3 min-w-0 pb-6 @[34rem]:mt-8",
  subjectMetadata: "[overflow-wrap:anywhere] text-[0.8125rem] leading-5 text-muted @[34rem]:text-sm",
  topicShell: "@[22rem]:@max-[34rem]:min-h-[19.0625rem] @[22rem]:@max-[34rem]:p-3",
  topicContent: "mt-4 min-w-0 pb-6 @[34rem]:mt-6 @[56rem]:mt-7",
  topicTitle: "@[22rem]:@max-[34rem]:text-[1.0625rem]",
  topicCount: "min-w-0 [overflow-wrap:anywhere] text-[0.8125rem] leading-tight text-muted @[22rem]:@max-[34rem]:text-[0.6875rem]",
  topicValue: "block text-[1.75rem] font-semibold leading-none text-foreground @[22rem]:@max-[34rem]:text-[1.375rem]",
};
export const materialCardFooter = "mt-auto flex items-center justify-between gap-1 border-t border-border pt-4 @[34rem]:gap-2";
export const materialCardAction = "min-h-11 w-[8.625rem] shrink-0 @[34rem]:min-h-12";
export const compactTopicAction = "@[22rem]:@max-[34rem]:w-22 @[22rem]:@max-[34rem]:px-2! @[22rem]:@max-[34rem]:text-xs!";
export const materialCardElevation = "[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:shadow-[0_4px_10px_rgba(111,58,79,0.10)] has-[[data-card-action]:active]:shadow-[0_1px_5px_rgba(111,58,79,0.08)]! motion-safe:transition-[translate,scale,box-shadow] motion-safe:[transition-duration:240ms,130ms,260ms] motion-safe:ease-[cubic-bezier(.2,.8,.2,1)] motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-data-[card-hover]/material:-translate-y-1 motion-safe:has-[[data-card-action]:active]:-translate-y-px! motion-safe:has-[[data-card-action]:active]:[transition-duration:130ms]";
export const materialActionPress = "group-not-data-[card-hover]/material:hover:not-active:bg-primary! motion-safe:active:scale-[.96] motion-safe:transition-[background-color,color,box-shadow,scale]! motion-safe:duration-[130ms] motion-safe:ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none";
export const toolbarClass = "flex min-w-0 scroll-mt-4 flex-wrap items-stretch gap-2 sm:gap-3";
export const controlClass = "min-h-11 min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover";


export const editorCanvasClass = "grid min-w-0 divide-y divide-border rounded-2xl border border-border bg-surface @[36rem]:grid-cols-2 @[36rem]:divide-x @[36rem]:divide-y-0";
export const editorSideClass = "min-w-0 space-y-3 p-4 min-[360px]:p-5 @[36rem]:p-6 @[52rem]:p-8";
export const writingAreaClass = "min-h-40 @[36rem]:min-h-50";
