"use client";

import { CheckCircle2, LockKeyhole } from "lucide-react";
import { Modal } from "@/components/ui/modal";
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

export function BadgeDetailsModal({ badge, onClose }: { badge: BadgePageItem | null; onClose: () => void }) {
  if (!badge) return null;
  const date = badge.unlocked ? earnedDate(badge.unlockedAt) : null;
  const StatusIcon = badge.unlocked ? CheckCircle2 : LockKeyhole;

  return (
    <Modal
      open
      onClose={onClose}
      action="view"
      size="lg"
      headerLayout="badge-details"
      title={badge.name}
      description={badge.unlocked ? "An achievement you've earned on your learning journey." : "Discover what it takes to earn this achievement."}
    >
      <div className="grid min-w-0 gap-5 sm:grid-cols-12 sm:items-start sm:gap-6">
        <div className="relative mx-auto flex w-full min-w-0 flex-col items-center overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_50%_38%,var(--surface)_0%,var(--background)_38%,var(--secondary-surface)_100%)] px-4 py-4 sm:col-span-5 sm:py-5">
          <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-5 h-28 w-28 -translate-x-1/2 rounded-full bg-surface/80 blur-2xl sm:top-6 sm:h-36 sm:w-36" />
          <div className="abii-enter-art relative z-10 h-28 w-28 sm:h-36 sm:w-36 lg:h-40 lg:w-40">
            <BadgeImage badgeId={badge.id} unlocked={badge.unlocked} alt={`${badge.name} ${badge.unlocked ? "unlocked" : "locked"} badge`} className="h-full w-full" priority />
          </div>
          <div className="abii-enter abii-enter-1 relative z-10 mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${badge.unlocked ? "bg-success-bg text-success-text" : "bg-surface/90 text-muted"}`}>
              <StatusIcon aria-hidden="true" className="h-3.5 w-3.5" />
              {badge.unlocked ? "Unlocked" : "Locked"}
            </span>
            <RarityIndicator rarity={badge.rarity} size="md" />
          </div>
          {date && <p className="relative z-10 mt-2 text-sm text-muted"><time dateTime={date.dateTime}>Earned {date.label}</time></p>}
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
      </div>
    </Modal>
  );
}
