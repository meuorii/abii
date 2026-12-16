import { useMemo, useRef } from "react";
import Image from "next/image";
import { LearnerEChart } from "@/components/charts/learner-echart";
import { useDashboardWidth } from "@/components/dashboard/use-dashboard-width";
import { RARITY_DEFINITIONS } from "@/lib/badges/images";
import { badgeLayout as layout, badgeRarities } from "./badges-layout";
import { badgeCollectionCounts, buildBadgeCollectionRing } from "./collection-presentation";
import type { BadgePageItem } from "./types";

export function CollectionProgress({ badges, onChartReady }: { badges: BadgePageItem[]; onChartReady?: () => void }) {
  const ring = useRef<HTMLDivElement>(null);
  const diameter = useDashboardWidth(ring);
  const { earned, total, remaining, percent } = badgeCollectionCounts(badges);
  const option = useMemo(() => buildBadgeCollectionRing(earned, total, diameter), [diameter, earned, total]);
  const remainingMessage = !total ? "No badges in the collection yet." : remaining === 0 ? "You’ve earned every badge." : remaining === 1 ? "1 badge left to earn." : remaining + " badges left to earn.";

  return (
    <section aria-labelledby="collection-progress-title" className={layout.surface + " @container/collection h-full"}>
      <h2 id="collection-progress-title" className={layout.heading}>Collection Progress</h2>
      <div className={layout.overviewSpacing + " " + layout.progress}>
        <div ref={ring} className={layout.ring}>
          <LearnerEChart option={option} label={percent === null ? "No badges in the collection yet" : percent + "% complete"} className="absolute inset-0 size-full" animateInitial={false} onInitialReady={onChartReady} onError={onChartReady} />
          <div aria-hidden="true" className={layout.ringLabel}>
            <span className={layout.percent}>{percent === null ? "—" : percent + "%"}</span>
            <span className="text-xs leading-tight text-muted">Complete</span>
          </div>
        </div>
        <div className={layout.progressText}>
          <p className={layout.countLine}>
            <span className={layout.earned}>{earned}</span>
            <span className={layout.total}><span aria-hidden="true">/</span><span className="sr-only"> of </span> {total}</span>
          </p>
          <p className={layout.earnedLabel}>Badges earned</p>
          <p className={layout.remaining}>{remainingMessage}</p>
        </div>
      </div>
    </section>
  );
}

export function RarityOverview({ badges }: { badges: BadgePageItem[] }) {
  return (
    <section aria-labelledby="badge-rarity-title" className={layout.surface + " @container/rarity h-full"}>
      <h2 id="badge-rarity-title" className={layout.heading}>Rarity Collection</h2>
      <dl className={layout.overviewSpacing + " " + layout.rarityGrid}>
        {badgeRarities.map((rarity) => {
          const definition = RARITY_DEFINITIONS[rarity];
          const { earned, total } = badgeCollectionCounts(badges.filter((badge) => badge.rarity === rarity));
          return <div key={rarity} className={layout.rarityItem}>
            <dt className={layout.rarityLabel + " order-last"}>{definition.label}</dt>
            <dd className={layout.rarityItem + " w-full"}>
              <Image src={definition.medalImage} alt="" width={88} height={88} sizes="(min-width: 1280px) 88px, (min-width: 768px) 72px, 56px" className={layout.medal} />
              <span className={layout.countLine + " " + layout.rarityCount}>
                <span className={layout.rarityEarned}>{earned}</span>
                <span className={layout.rarityTotal}><span aria-hidden="true">/</span><span className="sr-only"> of </span> {total}</span>
              </span>
            </dd>
          </div>;
        })}
      </dl>
    </section>
  );
}
