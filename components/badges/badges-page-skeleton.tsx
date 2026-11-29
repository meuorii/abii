import { SkeletonBlock, SkeletonCard, SkeletonRegion } from "@/components/ui/skeleton";
import { MainPageHeroSkeleton } from "@/components/ui/main-page-skeletons";
import { SkeletonCollection } from "@/components/ui/skeleton-collection";
import { BADGE_CATALOG } from "@/lib/badges/catalog";

function Block({ className = "" }: { className?: string }) { return <SkeletonBlock className={`rounded-xl ${className}`} />; }

export function BadgesPageSkeleton() {
  return <SkeletonRegion label="Loading badges page" className="mx-auto w-full min-w-0 space-y-5 p-4 pb-24 sm:p-6 xl:px-6">
    <MainPageHeroSkeleton variant="badges" />
    <section data-skeleton-section="statistics" className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 xl:grid-cols-4">
      <div data-skeleton-stat="total"><SkeletonCard className="min-h-32 rounded-[18px]"><Block className="h-3 w-24"/><Block className="mt-3 h-8 w-14"/><Block className="mt-2 h-3 w-28"/></SkeletonCard></div>
      <div data-skeleton-stat="unlocked"><SkeletonCard className="min-h-32 rounded-[18px]"><Block className="h-3 w-24"/><Block className="mt-3 h-8 w-14"/><Block className="mt-2 h-3 w-28"/></SkeletonCard></div>
      <div data-skeleton-stat="locked"><SkeletonCard className="min-h-32 rounded-[18px]"><Block className="h-3 w-24"/><Block className="mt-3 h-8 w-14"/><Block className="mt-2 h-3 w-28"/></SkeletonCard></div>
      <div data-skeleton-stat="collection"><SkeletonCard className="min-h-32 rounded-[18px]"><Block className="h-3 w-24"/><Block className="mt-3 h-8 w-14"/><Block className="mt-2 h-3 w-28"/></SkeletonCard></div>
    </section>
    <div className="grid min-w-0 items-stretch gap-3 xl:grid-cols-12 xl:gap-4"><section data-skeleton-section="collection-progress" className="min-w-0 xl:col-span-5"><SkeletonCard className="h-full rounded-[18px] bg-background"><Block className="h-5 w-48"/><Block className="mt-2 h-3 w-56"/><div className="mt-3 grid items-center gap-2 sm:grid-cols-2 xl:grid-cols-1"><Block className="mx-auto h-40 w-40 rounded-full"/><div className="space-y-3"><Block className="h-4 w-32"/><Block className="h-3 w-40"/><Block className="h-3 w-28"/></div></div></SkeletonCard></section>
    <section data-skeleton-section="rarity" className="min-w-0 xl:col-span-7"><SkeletonCard className="h-full rounded-[18px]"><Block className="h-5 w-40"/><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{[0,1,2,3].map(i=><div key={i} className="space-y-2 rounded-xl bg-background p-3"><div className="flex justify-between"><Block className="h-7 w-20"/><Block className="h-4 w-8"/></div><Block className="h-3 w-16"/><Block className="h-1.5 w-full rounded-full"/></div>)}</div></SkeletonCard></section></div>
    <section data-skeleton-section="filters" className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><Block className="h-7 w-56"/><Block className="h-4 w-24"/></div><SkeletonCard className="space-y-3 rounded-[18px]"><div className="flex flex-wrap gap-2">{[0,1,2].map(i=><Block key={i} className="h-9 w-24 rounded-full"/>)}</div><div className="grid gap-3 sm:grid-cols-2"><Block className="h-10 rounded-xl"/><Block className="h-10 rounded-xl"/></div></SkeletonCard></section>
    <section data-skeleton-section="badge-grid"><SkeletonCollection items={BADGE_CATALOG} className="grid min-w-0 grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 sm:gap-4" getKey={(badge) => badge.id} renderItem={()=><SkeletonCard className="min-w-0 rounded-[18px] p-3 sm:p-4"><div className="flex justify-between gap-2"><Block className="h-6 w-16"/><Block className="h-6 w-20"/></div><Block className="mx-auto mt-3 aspect-square w-full max-w-[104px] rounded-full bg-border sm:max-w-[124px] xl:max-w-[148px]"/><Block className="mx-auto mt-3 h-4 w-3/4"/><Block className="mt-4 h-2 w-full rounded-full"/></SkeletonCard>} /></section>
  </SkeletonRegion>;
}
