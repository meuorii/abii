"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeImage } from "@/components/badges/badge-image";
import type { VectorBadgeId } from "@/components/badges/badge-frames";
import { VectorBadge } from "@/components/badges/vector-badge";
import { BADGE_CATALOG, BADGE_RARITIES } from "@/lib/badges/catalog";
import type { BadgeId, BadgeRarity } from "@/lib/badges/types";

type Selected = { id: VectorBadgeId; name: string; badgeId?: BadgeId; rarity?: BadgeRarity };

const BADGES: Selected[] = BADGE_CATALOG.map(({ id, name }) => ({ id, name, badgeId: id }));
const MEDALS: Selected[] = Object.values(BADGE_RARITIES).map(({ id, label }) => ({ id: `medal-${id}`, name: `${label} medal`, rarity: id }));

export function BadgeLab() {
  const [selected, setSelected] = useState(BADGES[0]);
  const rarity = selected.rarity;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-4 py-8 text-foreground">
      <header className="flex flex-col gap-1">
        <Link href="/abii-lab" className="w-fit text-sm font-semibold text-primary hover:underline">Back to Abii animations</Link>
        <h1 className="text-2xl font-bold">Animated badges</h1>
        <p className="text-sm text-muted">Pick a badge to see it bigger.</p>
      </header>

      {/* Stays on screen while you scroll the list, so a tap always shows its result. */}
      <section aria-label="Selected badge" className="sticky top-2 z-10 flex items-center justify-center gap-6 rounded-2xl border border-border bg-[#FFF9FC] p-4 shadow-sm">
        <figure className="flex flex-col items-center gap-1">
          <VectorBadge key={selected.id} badgeId={selected.id} play="loop" label={`${selected.name}, animated`} className="aspect-square w-36 sm:w-52" />
          <figcaption className="text-sm font-semibold">{selected.name}</figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-1">
          <div className="aspect-square w-20 sm:w-28">
            {selected.badgeId ? (
              <BadgeImage badgeId={selected.badgeId} unlocked alt={`Current ${selected.name} image`} />
            ) : (
              rarity && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={BADGE_RARITIES[rarity].medalImage} alt={`Current ${selected.name} image`} className="size-full object-contain" />
              )
            )}
          </div>
          <figcaption className="text-xs text-muted">Current</figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-1">
          <VectorBadge badgeId={selected.id} locked label={`${selected.name}, locked`} className="aspect-square w-20 sm:w-28" />
          <figcaption className="text-xs text-muted">Locked</figcaption>
        </figure>
      </section>

      {[{ title: "Badges", items: BADGES }, { title: "Rarity medals", items: MEDALS }].map((group) => (
        <section key={group.title} className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{group.title}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {group.items.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected.id === item.id}
                onClick={() => setSelected(item)}
                className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-border p-4 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary/10"
              >
                <VectorBadge badgeId={item.id} play="loop" label="" className="aspect-square w-28" />
                <span className="text-center text-sm font-semibold">{item.name}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
