import { SkeletonBlock, SkeletonCard, SkeletonRegion } from "@/components/ui/skeleton";
import { MainPageHeroSkeleton } from "@/components/ui/main-page-skeletons";
import { SkeletonCollection } from "@/components/ui/skeleton-collection";
import { BADGE_CATALOG } from "@/lib/badges/catalog";
import { LearnerStatCardSkeleton } from "@/components/ui/learner-stat-card";

function Block({ className = "" }: { className?: string }) { return <SkeletonBlock className={`rounded-xl ${className}`} />; }

export function BadgesPageSkeleton() {
  return <SkeletonRegion label="Loading badges page" className="mx-auto w-full min-w-0 space-y-5 p-4 pb-24 sm:p-6 xl:px-6">
    <MainPageHeroSkeleton variant="badges" />
    <section data-skeleton-section="statistics" className="grid grid-cols-1 items-stretch gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4 sm:gap-4">
      <div data-skeleton-stat="total" className="h-full min-w-0"><LearnerStatCardSkeleton /></div>
      <div data-skeleton-stat="unlocked" className="h-full min-w-0"><LearnerStatCardSkeleton /></div>
      <div data-skeleton-stat="locked" className="h-full min-w-0"><LearnerStatCardSkeleton /></div>
      <div data-skeleton-stat="collection" className="h-full min-w-0"><LearnerStatCardSkeleton /></div>
    </section>
    <div className="grid min-w-0 items-stretch gap-3 xl:grid-cols-12 xl:gap-4"><section data-skeleton-section="collection-progress" className="min-w-0 xl:col-span-5"><SkeletonCard className="h-full rounded-[18px] bg-background"><Block className="h-5 w-48"/><Block className="mt-2 h-3 w-56"/><div className="mt-3 grid items-center gap-2 sm:grid-cols-2 xl:grid-cols-1"><Block className="mx-auto h-40 w-40 rounded-full"/><div className="space-y-3"><Block className="h-4 w-32"/><Block className="h-3 w-40"/><Block className="h-3 w-28"/></div></div></SkeletonCard></section>
    <section data-skeleton-section="rarity" className="min-w-0 xl:col-span-7"><SkeletonCard className="flex h-full min-w-0 flex-col rounded-[18px]"><Block className="h-5 w-40"/><Block className="mt-2 h-3 w-52"/><div className="mt-3 grid min-h-0 flex-1 auto-rows-fr grid-cols-2 items-stretch gap-2 xl:grid-cols-4 xl:gap-3">{[0,1,2,3].map(i=><div key={i} className="flex h-full min-w-0 flex-col items-center rounded-xl bg-background p-3 text-center sm:p-4"><Block className="size-14 rounded-full sm:size-16 xl:size-[72px]"/><Block className="mt-2 h-3 w-16"/><Block className="mt-2 h-7 w-12"/><Block className="mt-1 h-3 w-20"/><div className="mt-auto w-full pt-3"><Block className="h-1.5 w-full"/><Block className="mx-auto mt-1 h-3 w-16"/></div></div>)}</div></SkeletonCard></section></div>
    <section data-skeleton-section="filters" className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><Block className="h-7 w-56"/><Block className="h-4 w-24"/></div><SkeletonCard className="space-y-3 rounded-[18px]"><div className="flex flex-wrap gap-2">{[0,1,2].map(i=><Block key={i} className="h-9 w-24 rounded-full"/>)}</div><div className="grid gap-3 sm:grid-cols-2"><Block className="h-10 rounded-xl"/><Block className="h-10 rounded-xl"/></div></SkeletonCard></section>
    <section data-skeleton-section="badge-grid"><SkeletonCollection items={BADGE_CATALOG} className="grid min-w-0 grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 sm:gap-4" getKey={(badge) => badge.id} renderItem={()=><SkeletonCard className="min-w-0 rounded-[18px] p-3 sm:p-4"><div className="flex justify-between gap-2"><Block className="h-6 w-16"/><Block className="h-6 w-20"/></div><Block className="mx-auto mt-3 aspect-square w-full max-w-[104px] rounded-full bg-border sm:max-w-[124px] xl:max-w-[148px]"/><Block className="mx-auto mt-3 h-4 w-3/4"/><Block className="mt-4 h-2 w-full rounded-full"/></SkeletonCard>} /></section>
  </SkeletonRegion>;
}
