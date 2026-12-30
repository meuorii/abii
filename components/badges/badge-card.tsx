import { RARITY_DEFINITIONS } from "@/lib/badges/images";
import { BadgeImage } from "./badge-image";
import { badgeLayout } from "./badges-layout";
import type { BadgePageItem } from "./types";

export function BadgeCard({ badge, onSelect }: { badge: BadgePageItem; onSelect: (badge: BadgePageItem) => void }) {
  const status = badge.unlocked ? "Unlocked" : "Locked";
  return (
    <button type="button" onClick={() => onSelect(badge)} aria-haspopup="dialog" aria-label={badge.name + ", " + status + ". View details."} className={badgeLayout.tile}>
      <span className={badgeLayout.artwork}>
        <BadgeImage badgeId={badge.id} unlocked={badge.unlocked} alt="" play="loop" className="motion-safe:transition-transform motion-safe:duration-150 motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.035] motion-safe:group-active:scale-[.98]" />
      </span>
      <span className={badgeLayout.name + " group-active:text-primary-active"}>{badge.name}</span>
      <span className={badgeLayout.metadata}>
        <span>{RARITY_DEFINITIONS[badge.rarity].label}</span>
        <span aria-hidden="true">·</span>
        <span>{status}</span>
      </span>
    </button>
  );
}
