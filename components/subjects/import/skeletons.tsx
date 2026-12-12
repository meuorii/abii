import { LearnerPaginationSkeleton } from "@/components/ui/learner-pagination";
import { SkeletonBlock, SkeletonRegion } from "@/components/ui/skeleton";
import { FLASHCARDS_PAGE_SIZE } from "@/lib/subjects/workspace";
import { actions, dropArea, readingColumn, surface, utility } from "./layout";

function bar(size: string) {
  return <SkeletonBlock className={`rounded-lg ${size}`} />;
}

export function UploadSkeleton() {
  return <div className={utility}>
    <div className="space-y-2">{bar("h-6 w-3/5")}{bar("h-4 w-2/5")}</div>
    <div className={`${dropArea} justify-items-center border-border bg-background`}>
      {bar("h-5 w-42")}{bar("h-8 w-32")}{bar("h-11 w-28")}
    </div>
    {bar("h-36 w-full sm:h-16")}{bar("h-11 w-3/5")}{bar("h-11 w-full")}
  </div>;
}

export function ReviewSkeleton() {
  return <SkeletonRegion label="Checking import" className={readingColumn}>
    <div className={`${surface} space-y-3`}>{bar("h-6 w-3/5")}{bar("h-4 w-4/5")}{bar("h-4 w-2/3")}</div>
    <div className="flex min-h-11 items-center justify-between">{bar("h-5 w-1/2")}{bar("h-4 w-1/4")}</div>
    {Array.from({ length: FLASHCARDS_PAGE_SIZE }, (_, index) => <div key={index} className={`${surface} space-y-5`}>
      <div className="flex min-h-11 items-center justify-between">{bar("h-5 w-1/4")}{bar("h-5 w-1/3")}</div>
      {bar("h-12 w-3/4")}{bar("h-16 w-full")}{bar("h-4 w-1/3")}
    </div>)}
    <LearnerPaginationSkeleton editorial />
    <div className={actions}>{bar("h-11 @[32rem]:w-44")}{bar("h-11 @[32rem]:w-36")}</div>
  </SkeletonRegion>;
}
