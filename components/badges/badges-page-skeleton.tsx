import { MainPageHeroSkeleton } from "@/components/ui/main-page-skeletons";
import { SkeletonBlock, SkeletonRegion } from "@/components/ui/skeleton";
import { SkeletonCollection } from "@/components/ui/skeleton-collection";
import { BADGE_CATALOG } from "@/lib/badges/catalog";
import { RARITY_DEFINITIONS } from "@/lib/badges/images";
import { badgeLayout as layout, badgeRarities, badgeStatuses } from "./badges-layout";
import type { BadgePageItem } from "./types";

function Text({ text, className = "" }: { text: string; className?: string }) {
  return <div className={"relative w-fit max-w-full " + className}>
    <span className="invisible">{text}</span>
    <SkeletonBlock className="absolute! inset-x-0 top-[.23em] h-[.67em] rounded" />
  </div>;
}

export function BadgesPageSkeleton({ badges, showCollection = true }: {
  badges?: readonly BadgePageItem[];
  showCollection?: boolean;
} = {}) {
  const catalog: readonly (Pick<BadgePageItem, "id" | "name" | "rarity"> & { unlocked?: boolean })[] = badges ?? BADGE_CATALOG;
  return (
    <SkeletonRegion label="Loading badges page" className={layout.workspace}>
      <MainPageHeroSkeleton variant="badges" />
      {showCollection && <>
        <div className={layout.overview}>
          <section data-skeleton-section="collection-progress" className={layout.surface + " @container/collection"}>
            <Text text="Collection Progress" className={layout.heading} />
            <div className={layout.overviewSpacing + " " + layout.progress}>
              <div className={layout.ring + " rounded-full border-[8px] border-(--skeleton-base) md:border-[10px] xl:border-[12px]"}>
                <div className={layout.ringLabel}>
                  <Text text="00%" className={layout.percent} />
                  <Text text="Complete" className="text-xs leading-tight" />
                </div>
              </div>
              <div className={layout.progressText}>
                <div className={layout.countLine}><Text text="00" className={layout.earned} /><Text text={"/ " + catalog.length} className={layout.total} /></div>
                <Text text="Badges earned" className={layout.earnedLabel} />
                <Text text="Badges left to earn" className={layout.remaining} />
              </div>
            </div>
          </section>
          <section data-skeleton-section="rarity" className={layout.surface + " @container/rarity"}>
            <Text text="Rarity Collection" className={layout.heading} />
            <div className={layout.overviewSpacing + " " + layout.rarityGrid}>
              {badgeRarities.map((rarity) => (
                <div key={rarity} className={layout.rarityItem}>
                  <SkeletonBlock className={layout.medal + " rounded-full"} />
                  <div className={layout.countLine + " " + layout.rarityCount}>
                    <Text text="0" className={layout.rarityEarned} />
                    <Text text="/ 0" className={layout.rarityTotal} />
                  </div>
                  <Text text={RARITY_DEFINITIONS[rarity].label} className={layout.rarityLabel} />
                </div>
              ))}
            </div>
          </section>
        </div>
        <section data-skeleton-section="badge-grid" className={layout.surface + " @container/gallery"}>
          <div className={layout.galleryHeader}>
            <Text text="Achievement Badges" className={layout.heading} />
            <Text text={"Showing " + catalog.length + " of " + catalog.length + " badges"} className="text-sm" />
          </div>
          <div className={layout.toolbar}>
            <div className={layout.statuses}>
              {badgeStatuses.map(([id, label]) => <div key={id} className={layout.status + " border-transparent"}>
                <Text text={label + " " + catalog.length} />
              </div>)}
            </div>
            <div className={layout.filterToggle}><SkeletonBlock className="size-4 rounded" /><Text text="Filters" /></div>
            <div className={layout.filterFields + " hidden @min-[650px]/gallery:flex"}>
              <SkeletonBlock className={layout.select + " w-28!"} />
              <SkeletonBlock className={layout.select + " w-32!"} />
            </div>
          </div>
          <SkeletonCollection items={catalog} className={layout.galleryGrid} getKey={(badge) => badge.id} renderItem={(badge) => (
            <div className={layout.tile}>
              <SkeletonBlock className={layout.artwork + " rounded-full"} />
              <Text className={layout.name} text={badge.name} />
              <div className={layout.metadata}><Text text={RARITY_DEFINITIONS[badge.rarity].label} /><Text text="·" /><Text text={badge.unlocked === false ? "Locked" : "Unlocked"} /></div>
            </div>
          )} />
        </section>
      </>}
    </SkeletonRegion>
  );
}
