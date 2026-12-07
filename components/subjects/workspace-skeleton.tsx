
import { SkeletonBlock, SkeletonRegion } from "@/components/ui/skeleton";
import { LearnerPaginationSkeleton } from "@/components/ui/learner-pagination";
import { FLASHCARDS_PAGE_SIZE, MATERIALS_PAGE_SIZE } from "@/lib/subjects/workspace";
import { collectionGrid, editorCanvasClass, editorSideClass, toolbarClass, workspaceClass, writingAreaClass } from "./workspace-layout";

type Kind = keyof typeof collectionGrid | "flashcards" | "editor";
const bar = (className: string) => <SkeletonBlock className={`rounded-lg ${className}`} />;

function CollectionCard({ kind }: { kind: Kind }) {
  if (kind === "folders") return <div className="relative flex min-h-56 flex-col justify-end rounded-2xl bg-secondary-surface p-3 @[34rem]:min-h-68 @[34rem]:p-4 @[52rem]:min-h-74">
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-20 rounded-t-2xl bg-primary/30 @[34rem]:h-28" />
    <div className="absolute left-[25%] top-3 w-1/3 -rotate-12">{bar("h-16 bg-surface @[34rem]:h-24")}</div>
    <div className="absolute right-[23%] top-3 w-1/3 rotate-12">{bar("h-16 bg-background @[34rem]:h-24")}</div>
    {bar("mb-3 h-5 w-3/4")}<div className="flex items-center justify-between gap-1">{bar("h-3 w-1/3")}{bar("size-11 shrink-0")}</div>
  </div>;
  if (kind === "flashcards") return <div className="space-y-5 rounded-xl border border-border bg-surface p-4 sm:p-5" data-skeleton-flashcard>
    <div className="flex items-center justify-between gap-2 border-b border-border pb-3">{bar("h-4 w-20")}<div className="flex gap-1">{bar("size-11")}{bar("size-11")}{bar("size-11")}</div></div>
    {bar("h-4 w-4/5")}{bar("h-14 w-full bg-secondary-surface")}
  </div>;
  return <div className={`flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3 @[34rem]:p-4 ${kind === "subjects" ? "min-h-72" : "min-h-60 @[34rem]:min-h-68"}`}>
    {kind === "subjects" ? <div className="flex justify-between">{bar("size-12 rounded-full")}{bar("size-11")}</div> :
      <div className="relative grid h-24 place-items-center rounded-xl bg-secondary-surface @[34rem]:h-32"><div className="-rotate-9">{bar("h-10 w-20 bg-surface")}</div>
        <div className="absolute right-1 top-1">{bar("size-11")}</div></div>}
    {kind === "subjects" && bar("mt-2 h-3 w-1/3")}{bar("h-5 w-3/4")}
    {kind === "subjects" && <div className="mb-4 flex gap-2">{bar("h-6 w-16")}{bar("h-6 w-20")}</div>}
    <div className="mt-auto flex items-center justify-between gap-1 border-t border-border pt-3">{bar("h-8 w-1/3")}{bar("h-11 w-24 shrink-0")}</div>
  </div>;
}

export function WorkspaceSkeleton({ kind, tabs, crumbs = 0, count, enumeration }: {
  kind: Kind;
  tabs?: "library" | "subject";
  crumbs?: number;
  count?: number;
  enumeration?: boolean;
}) {
  const pageSize = kind === "flashcards" ? FLASHCARDS_PAGE_SIZE : MATERIALS_PAGE_SIZE;
  return <SkeletonRegion label="Loading study workspace" className={workspaceClass}>
    {crumbs > 0 && <div aria-hidden="true" data-skeleton-section="breadcrumb" className="flex items-center gap-2">
      {bar("size-11 sm:hidden")}
      {Array.from({ length: crumbs }, (_, index) => <div key={index} className="hidden sm:block">{bar("h-4 w-20")}</div>)}
    </div>}
    <div data-skeleton-section="hero" className="relative grid min-h-[180px] grid-cols-[7fr_3fr] overflow-hidden rounded-2xl border border-border bg-secondary-surface sm:min-h-[240px] sm:grid-cols-[3fr_2fr] sm:rounded-[20px] lg:min-h-[280px]">
      <div className="flex flex-col justify-center gap-3 p-4 sm:p-6 lg:p-8">{bar("h-3 w-2/5")}{bar("h-7 w-4/5 sm:h-9")}{bar("h-3 w-4/5")}</div>
      <div className="flex items-end justify-end pr-3 sm:pr-6 lg:pr-8">{bar("aspect-[926/1184] w-[min(100%,7.75rem)] sm:w-[min(100%,10.5rem)] lg:w-[min(100%,12.25rem)] rounded-t-full bg-border")}</div>
    </div>
    <div className="@container min-w-0 space-y-5">
      {tabs && <div data-skeleton-section="tabs" className="flex flex-wrap justify-between gap-2 border-b border-border">
        <div className="flex gap-4">{bar("h-11 w-16")}{bar("h-11 w-24")}</div>
        {tabs === "subject" && <div className="flex gap-2 pb-2">{bar("h-11 w-28")}{bar("size-11")}</div>}
      </div>}
      {kind === "editor" ? <>
        <div className="space-y-2">{bar("h-6 w-40")}{bar("h-4 w-28")}</div>
        <div className="grid gap-4 @[36rem]:grid-cols-2"><div className="space-y-2">{bar("h-4 w-12")}{bar("h-11 w-full")}</div><div className="space-y-2">{bar("h-4 w-28")}{bar("h-11 w-full")}</div></div>
        <div data-writing-canvas-skeleton className={editorCanvasClass}>
          {[0, 1].map(side => <div key={side} className={editorSideClass}>{bar("h-3 w-12")}{bar("h-5 w-24")}<div className={`${writingAreaClass} space-y-4`}>{bar("h-4 w-3/4")}{side === 1 && enumeration && <>{bar("h-4 w-2/3")}{bar("h-5 w-24")}</>}</div></div>)}
        </div>
        {bar("h-11 w-28")}
        <div className="grid grid-cols-[2fr_3fr] gap-2 @[36rem]:flex @[36rem]:justify-end">{bar("h-11 @[36rem]:w-24")}{bar("h-11 @[36rem]:w-36")}</div>
      </> : <>
        {!tabs && bar("h-6 w-24")}
        <div data-skeleton-section="collection-toolbar" className={toolbarClass}>
          {bar("h-11 w-full @[34rem]:w-auto @[34rem]:flex-1")}
          {bar("h-11 min-w-28 flex-1 @[34rem]:flex-none")}
          {((kind === "subjects" && tabs === "library") || (kind === "flashcards" && tabs === "subject")) && bar("h-11 min-w-28 flex-1 @[34rem]:flex-none")}
          {kind === "flashcards" && !tabs && bar("h-11 w-28")}
          {bar(kind === "flashcards" ? "h-11 w-full @[34rem]:w-28" : "h-11 w-28")}
        </div>
        <div data-skeleton-section="collection" className={kind === "flashcards" ? "space-y-4" : collectionGrid[kind]}>
          {Array.from({ length: Math.min(count ?? pageSize, pageSize) }, (_, index) => <CollectionCard key={index} kind={kind} />)}
        </div>
        {(count === undefined || count > pageSize) && <LearnerPaginationSkeleton />}
      </>}
    </div>
  </SkeletonRegion>;
}
