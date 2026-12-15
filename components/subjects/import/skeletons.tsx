import { LearnerPaginationSkeleton } from "@/components/ui/learner-pagination";
import { SkeletonBlock, SkeletonRegion } from "@/components/ui/skeleton";
import { FLASHCARDS_PAGE_SIZE } from "@/lib/subjects/workspace";
import { actions, dropArea, readingColumn, utility } from "./layout";

function bar(size: string) {
  return <SkeletonBlock className={`rounded-lg ${size}`} />;
}

export function UploadSkeleton() {
  return <div className={utility}>
    <div className="space-y-2">{bar("h-6 w-3/5")}{bar("h-4 w-2/5")}</div>
    <div className={`${dropArea} justify-items-center border-border bg-background`}>
      {bar("h-5 w-42")}{bar("h-8 w-32")}{bar("h-11 w-28")}
    </div>
    {bar("h-11 w-4/5")}{bar("h-36 w-full sm:h-16")}{bar("h-11 w-3/5")}
    <div className={actions}>{bar("h-11 @[32rem]:w-44")}{bar("h-11 @[32rem]:w-24")}</div>
  </div>;
}

export function ReviewSkeleton({ count }: { count?: number }) {
  return <SkeletonRegion label="Loading flashcards" className={readingColumn}>
    <div className="space-y-2">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="space-y-1">{bar("h-7 w-32 sm:h-8")}{bar("h-5 w-20")}</div>
        <div className="flex min-h-11 items-center gap-2">{bar("size-4")}{bar("h-4 w-16")}</div>
      </div>
      {bar("h-12 w-4/5 sm:h-6")}
    </div>
    {Array.from({ length: Math.min(count ?? FLASHCARDS_PAGE_SIZE, FLASHCARDS_PAGE_SIZE) }, (_, index) =>
      <div key={index} data-skeleton-flashcard className="min-w-0 space-y-5 rounded-xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex min-h-11 items-center gap-2">{bar("size-4")}{bar("h-4 w-16")}</div>
          <div className="flex gap-1">{bar("size-11")}{bar("size-11")}{bar("size-11")}</div>
        </div>
        {bar("h-6 w-3/4")}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-secondary-surface p-4">
          {bar("h-3 w-11")}{bar("h-[22px] w-2/3")}
        </div>
      </div>)}
    {(count === undefined || count > FLASHCARDS_PAGE_SIZE) && <LearnerPaginationSkeleton />}
    <div className={actions}>{bar("h-11 @[32rem]:w-44")}{bar("h-11 @[32rem]:w-20")}</div>
  </SkeletonRegion>;
}
