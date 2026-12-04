import { SkeletonBlock } from "@/components/ui/skeleton";

export function StudyCalendarPlotSkeleton() {
  return <div aria-hidden="true" className="mx-auto w-full max-w-md">
    <div className="mb-2 ml-5 flex justify-between pr-8"><SkeletonBlock className="h-2 w-6 rounded"/><SkeletonBlock className="h-2 w-6 rounded"/><SkeletonBlock className="h-2 w-6 rounded"/></div>
    <div className="ml-5 grid grid-cols-[repeat(14,minmax(0,1fr))] gap-0.5">
      {Array.from({ length: 98 }, (_, index) => <SkeletonBlock key={index} className="aspect-square rounded-sm"/>)}
    </div>
  </div>;
}
