import { SkeletonBlock } from "@/components/ui/skeleton";

export function StudyCalendarPlotSkeleton({ weeks = 14 }: { weeks?: number } = {}) {
  return <div aria-hidden="true" className="mx-auto w-full max-w-md">
    <div className="relative ml-6 h-5 text-[10px]"><SkeletonBlock className="absolute left-[8%] top-2 h-2 w-6 rounded"/><SkeletonBlock className="absolute left-[46%] top-2 h-2 w-6 rounded"/><SkeletonBlock className="absolute left-[82%] top-2 h-2 w-6 rounded"/></div>
    <div className="grid min-w-0 grid-cols-[1.25rem_minmax(0,1fr)] gap-1">
      <div className="grid grid-rows-7 items-center gap-y-2"><SkeletonBlock className="h-2 w-2 rounded"/><span/><SkeletonBlock className="h-2 w-2 rounded"/><span/><SkeletonBlock className="h-2 w-2 rounded"/><span/><SkeletonBlock className="h-2 w-2 rounded"/></div>
      <div className="grid" style={{ aspectRatio: weeks + " / 7", gridTemplateColumns: `repeat(${weeks},minmax(0,1fr))`, gridTemplateRows: "repeat(7,minmax(0,1fr))" }}>
        {Array.from({ length: weeks * 7 }, (_, index) => <SkeletonBlock key={index} className="m-[1.5px] rounded-sm"/>)}
      </div>
    </div>
  </div>;
}
