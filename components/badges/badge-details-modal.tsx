"use client";

import { CheckCircle2, LockKeyhole } from "lucide-react";
import { Modal, modalPrimaryClass } from "@/components/ui/modal";
import { RARITY_DEFINITIONS } from "@/lib/badges/images";
import { BadgeImage } from "./badge-image";
import { BadgeProgress, remainingRequirement } from "./badge-progress";
import { RarityIndicator } from "./rarity-indicator";
import type { BadgePageItem } from "./types";

function earnedDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return {
    dateTime: date.toISOString(),
    label: date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }),
  };
}

const detailHeading = "text-base leading-tight font-semibold text-foreground md:text-[17px] xl:text-lg";
const detailCopy = "mt-1.5 text-sm leading-normal wrap-anywhere text-muted md:mt-2 xl:text-[15px]";

function EditorialBadgeDetails({ badge, date }: { badge: BadgePageItem; date: ReturnType<typeof earnedDate> }) {
  return (
    <div className="@container/badge-details">
      <div className="grid min-w-0 items-start gap-6 xl:gap-8 @min-[460px]/badge-details:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-w-0 flex-col items-center text-center">
          <div className="abii-enter-art aspect-square w-[clamp(96px,36cqw,128px)] max-w-full md:w-[148px] xl:w-[176px]">
            <BadgeImage badgeId={badge.id} unlocked={badge.unlocked} alt={badge.name + (badge.unlocked ? " unlocked badge" : " locked badge")} play="loop" />
          </div>
          <p className="abii-enter abii-enter-1 mt-3 flex flex-wrap justify-center gap-x-2 text-xs wrap-anywhere text-muted md:text-[13px] xl:text-sm">
            <span>{RARITY_DEFINITIONS[badge.rarity].label}</span>
            <span aria-hidden="true">·</span>
            <span>{badge.unlocked ? "Unlocked" : "Locked"}</span>
          </p>
        </div>
        <div className="grid min-w-0 gap-6 xl:gap-7">
          <section className="abii-enter abii-enter-2" aria-labelledby="badge-about-heading">
            <h3 id="badge-about-heading" className={detailHeading}>About this achievement</h3>
            <p className={detailCopy}>{badge.description}</p>
          </section>
          <section className="abii-enter abii-enter-3" aria-labelledby="badge-requirement-heading">
            <h3 id="badge-requirement-heading" className={detailHeading}>{badge.unlocked ? "How you earned it" : "How to unlock"}</h3>
            <p className={detailCopy}>{badge.instructions}</p>
          </section>
          {date && <section>
            <h3 className={detailHeading}>Date earned</h3>
            <p className={detailCopy}><time dateTime={date.dateTime}>{date.label}</time></p>
          </section>}
        </div>
      </div>
      {badge.unlocked ? (
        <div role="status" className="abii-enter abii-enter-4 mt-6 flex items-start gap-3 rounded-2xl bg-success-bg p-4 text-success-text md:mt-7 md:p-5 xl:mt-8 xl:gap-4 xl:rounded-[18px] xl:p-6">
          <CheckCircle2 aria-hidden="true" className="size-6 shrink-0 xl:size-7" />
          <div className="min-w-0 wrap-anywhere">
            <h3 className="text-sm leading-tight font-semibold md:text-[15px] xl:text-base">Achievement completed</h3>
            <p className="mt-1.5 text-[13px] leading-snug md:text-sm">Permanently added to your collection.</p>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid min-w-0 gap-4 md:mt-7 xl:mt-8">
          {badge.historicalNote && <p className="abii-enter abii-enter-3 rounded-xl bg-background p-4 text-sm leading-snug wrap-anywhere text-muted xl:text-[15px]">{badge.historicalNote}</p>}
          <section aria-labelledby="badge-progress-heading" className="abii-enter abii-enter-4">
            <h3 id="badge-progress-heading" className={detailHeading}>Your Progress</h3>
            <div className="mt-2"><BadgeProgress badge={badge} editorial /></div>
            <p className={detailCopy}>{remainingRequirement(badge)}</p>
          </section>
        </div>
      )}
    </div>
  );
}

export function BadgeDetailsModal({ badge, onClose, collection = false }: { badge: BadgePageItem | null; onClose: () => void; collection?: boolean }) {
  if (!badge) return null;
  const date = badge.unlocked ? earnedDate(badge.unlockedAt) : null;
  const StatusIcon = badge.unlocked ? CheckCircle2 : LockKeyhole;

  return (
    <Modal presentation="editorial"
      open
      onClose={onClose}
      action="view"
      size="lg"
      headerLayout={collection ? "badge-collection" : "badge-details"}
      accent={collection ? "" : undefined}
      title={badge.name}
      eyebrow={badge.unlocked ? "Achievement unlocked" : "Your next achievement"}
      description={badge.unlocked ? "Celebrate your learning achievement." : "Discover what it takes to earn this badge."}
      footer={<button type="button" className={modalPrimaryClass + (collection ? " col-span-full min-h-12!" : "")} onClick={onClose}>Close</button>}
    >
      {collection ? <EditorialBadgeDetails badge={badge} date={date} /> : <div className="grid min-w-0 gap-4 sm:grid-cols-12 sm:items-start">
        <div className="relative mx-auto flex w-full min-w-0 flex-col items-center overflow-hidden rounded-2xl bg-secondary-surface px-4 py-4 sm:col-span-5 sm:py-5">
          <div className="abii-enter-art relative z-10 h-32 w-32 sm:h-36 sm:w-36 lg:h-40 lg:w-40">
            <BadgeImage badgeId={badge.id} unlocked={badge.unlocked} alt={`${badge.name} ${badge.unlocked ? "unlocked" : "locked"} badge`} className="h-full w-full" play="loop" />
          </div>
          <div className="abii-enter abii-enter-1 relative z-10 mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${badge.unlocked ? "bg-success-bg text-success-text" : "bg-surface/90 text-muted"}`}>
              <StatusIcon aria-hidden="true" className="h-3.5 w-3.5" />
              {badge.unlocked ? "Unlocked" : "Locked"}
            </span>
            <RarityIndicator rarity={badge.rarity} size="md" />
          </div>
        </div>

        <div className="min-w-0 space-y-5 sm:col-span-7">
        <section className="abii-enter abii-enter-2" aria-labelledby="badge-about-heading">
          <h3 id="badge-about-heading" className="text-sm font-semibold text-foreground">About This Achievement</h3>
          <p className="mt-1.5 break-words text-sm leading-[1.6] text-muted">{badge.description}</p>
        </section>

        <section className="abii-enter abii-enter-3 border-t border-border pt-4" aria-labelledby="badge-requirement-heading">
          <h3 id="badge-requirement-heading" className="text-sm font-semibold text-foreground">{badge.unlocked ? "How You Earned It" : "How to Unlock"}</h3>
          <p className="mt-1.5 break-words text-sm leading-[1.6] text-muted">{badge.instructions}</p>
        </section>

        {date && <section className="border-t border-border pt-4"><h3 className="text-sm font-semibold text-foreground">Date earned</h3><p className="mt-1.5 text-sm text-muted"><time dateTime={date.dateTime}>{date.label}</time></p></section>}
        </div>
        <div className="min-w-0 space-y-4 sm:col-span-12">
        {badge.historicalNote && !badge.unlocked && <p className="abii-enter abii-enter-3 rounded-xl bg-background px-3.5 py-3 text-sm leading-[1.55] text-muted">{badge.historicalNote}</p>}

        {badge.unlocked ? <div role="status" className="abii-enter abii-enter-4 flex items-start gap-2.5 rounded-xl bg-success-bg px-3.5 py-3 text-sm leading-[1.55] text-success-text">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <p><span className="font-semibold">Achievement completed.</span> Permanently added to your collection.</p>
        </div> : <section aria-labelledby="badge-progress-heading" className="abii-enter abii-enter-4 border-t border-border pt-4">
          <h3 id="badge-progress-heading" className="text-sm font-semibold text-foreground">Your Progress</h3>
          <div className="mt-2.5"><BadgeProgress badge={badge} /></div>
          <p className="mt-2.5 break-words text-sm leading-[1.55] text-muted">{remainingRequirement(badge)}</p>
        </section>}
        </div>
      </div>}
    </Modal>
  );
}
