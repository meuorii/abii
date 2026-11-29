import { SkeletonBlock } from "@/components/ui/skeleton";
import { UnknownCollectionPlaceholder } from "@/components/ui/skeleton-collection";

/** Shared shape-only content for the streamed fallback and route skeletons. */
export function FeaturedBadgesSkeletonContent({ surface = "dashboard" }: { surface?: "dashboard" | "progress" }) {
  return <div aria-hidden="true" className="min-w-0 rounded-[18px] border border-border bg-surface p-4 sm:p-5">
    <div className="mb-4 flex items-center gap-2.5"><SkeletonBlock className="h-9 w-9 rounded-xl" /><div className="space-y-2"><SkeletonBlock className="h-4 w-36 rounded" /><SkeletonBlock className="h-3 w-56 max-w-full rounded" /></div></div>
    {surface === "progress" ? <div className="grid grid-cols-3 gap-2.5">{[0, 1, 2].map((index) => <div key={index} className="flex min-h-[88px] min-w-0 items-center justify-center rounded-xl border border-dashed border-border bg-background p-2 sm:min-h-[106px]"><div className="flex min-w-0 flex-col items-center gap-2 sm:flex-row"><SkeletonBlock className="size-10 shrink-0 rounded-full"/><div className="hidden min-w-0 space-y-2 sm:block"><SkeletonBlock className="h-3 w-20 max-w-full"/><SkeletonBlock className="h-2 w-14"/></div></div></div>)}</div> : <UnknownCollectionPlaceholder className="px-0 py-1" />}
  </div>;
}
