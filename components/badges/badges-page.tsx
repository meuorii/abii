"use client";

import { learnerUnderlineState } from "@/components/ui/learner-underline-state";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { RotateCw, SlidersHorizontal } from "lucide-react";
import { BADGE_CATALOG, BADGE_CATEGORIES_METADATA } from "@/lib/badges/catalog";
import { RARITY_DEFINITIONS } from "@/lib/badges/images";
import { subscribeToAchievementActivity } from "@/lib/badges/client-sync";
import { watchDashboardArtwork } from "@/components/dashboard/dashboard-artwork";
import { ScrollReveal, StaggerItem } from "@/components/motion/scroll-reveal";
import { Button } from "@/components/ui/button";
import { BadgeCard } from "./badge-card";
import { BadgeDetailsModal } from "./badge-details-modal";
import { BadgeHero } from "./badge-hero";
import { BadgesPageSkeleton } from "./badges-page-skeleton";
import { CollectionProgress, RarityOverview } from "./badges-overview";
import { badgeLayout as layout, badgeRarities, badgeStatuses } from "./badges-layout";
import { countBadgeStatuses, filterBadges, type BadgeCategoryFilter, type BadgeRarityFilter, type BadgeStatusFilter } from "./filtering";
import type { BadgePageData, BadgePageItem } from "./types";

const categoryOrder = Array.from(new Set(BADGE_CATALOG.map((badge) => badge.category)));
const EMPTY_BADGES: BadgePageItem[] = [];
const clearClass = "min-h-11 rounded-md px-2 text-sm font-semibold text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary-hover";

export function BadgesPage({ initialData, initialError = false }: {
  initialData: BadgePageData | null;
  initialError?: boolean;
}) {
  const [data, setData] = useState(initialData);
  const [error, setError] = useState(initialError);
  const [retrying, setRetrying] = useState(false);
  const [status, setStatus] = useState<BadgeStatusFilter>("all");
  const [rarity, setRarity] = useState<BadgeRarityFilter>("all");
  const [category, setCategory] = useState<BadgeCategoryFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedBadgeId, setSelectedBadgeId] = useState<BadgePageItem["id"] | null>(null);
  const [artwork, setArtwork] = useState<"pending" | "ready" | "failed">("pending");
  const [chartReady, setChartReady] = useState(!initialData || initialError);
  const markChartReady = useCallback(() => setChartReady(true), []);
  const heroRef = useRef<HTMLDivElement>(null);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const statusControls = useRef<HTMLDivElement>(null);
  const filterId = useId();
  const unavailable = error || !data;
  const ready = artwork !== "pending" && (chartReady || unavailable);

  const badges = data?.badges ?? EMPTY_BADGES;
  const selectedBadge = selectedBadgeId ? badges.find((badge) => badge.id === selectedBadgeId) ?? null : null;
  const statusCounts = useMemo(() => countBadgeStatuses(badges, rarity, category), [badges, rarity, category]);
  const visibleBadges = useMemo(() => filterBadges(badges, status, rarity, category), [badges, status, rarity, category]);
  const additionalFilters = Number(rarity !== "all") + Number(category !== "all");
  const hasFilters = status !== "all" || additionalFilters > 0;

  const refresh = useCallback(async () => {
    setRetrying(true);
    try {
      const response = await fetch("/api/badges", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || !Array.isArray(payload.badges)) throw new Error(payload.error || "Achievements could not be loaded.");
      setData(payload as BadgePageData);
      setError(false);
    } catch {
      if (!data) setError(true);
    } finally {
      setRetrying(false);
    }
  }, [data]);

  useEffect(() => subscribeToAchievementActivity(() => { void refresh(); }), [refresh]);
  useEffect(() => watchDashboardArtwork(heroRef.current?.querySelector("img") ?? null, setArtwork), []);
  useEffect(() => {
    if (initialData) setData(initialData);
    setError(initialError);
  }, [initialData, initialError]);

  function clearFilters() {
    setStatus("all");
    setRarity("all");
    setCategory("all");
  }

  function dismissFilters() {
    setFiltersOpen(false);
    filterTrigger.current?.focus({ preventScroll: true });
  }

  function closeBadgeDetails() {
    setSelectedBadgeId(null);
    if (!visibleBadges.some((badge) => badge.id === selectedBadgeId)) {
      requestAnimationFrame(() => statusControls.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus());
    }
  }

  return (
    <div className="relative min-w-0" aria-busy={!ready}>
      {!ready && <BadgesPageSkeleton badges={data?.badges} showCollection={!unavailable} />}
      <div className={layout.workspace + (ready ? "" : " invisible absolute inset-x-0 top-0")} inert={!ready} aria-hidden={!ready || undefined}>
        <div ref={heroRef} className={artwork === "failed" ? "[&_.abii-page-hero__mascot]:hidden" : undefined}>
          <BadgeHero animateEntrance={ready} />
        </div>
        {unavailable ? <section role="alert" className={layout.surface}>
          <h2 className={layout.heading}>Your achievements couldn&apos;t load.</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">Please try again. Your earned badges and learning progress are saved to your account.</p>
          <Button disabled={retrying} onClick={() => void refresh()} className="mt-5">
            <RotateCw aria-hidden="true" className={"size-4" + (retrying ? " motion-safe:animate-spin" : "")} />
            {retrying ? "Trying again…" : "Try again"}
          </Button>
        </section> : <>
          <div className={layout.overview}>
            <ScrollReveal enabled={ready} preset="card" revealOnFocus className="min-w-0">
              <CollectionProgress badges={badges} onChartReady={markChartReady} />
            </ScrollReveal>
            {ready && <ScrollReveal preset="card" delay={0.12} revealOnFocus className="min-w-0">
              <RarityOverview badges={badges} />
            </ScrollReveal>}
          </div>

          {ready && <section aria-labelledby="badge-collection-title" className={layout.surface + " @container/gallery"}>
            <ScrollReveal ownership="layout" delay={0.24} revealOnFocus>
              <div className={layout.galleryHeader}>
                <h2 id="badge-collection-title" className={layout.heading}>Achievement Badges</h2>
                <p role="status" className="text-sm text-muted">Showing {visibleBadges.length} of {badges.length} badges</p>
              </div>
              <div className={layout.toolbar} onKeyDown={(event) => {
                if (event.key === "Escape" && filtersOpen && filterTrigger.current?.getClientRects().length) {
                  event.preventDefault();
                  dismissFilters();
                }
              }}>
                <div ref={statusControls} role="group" aria-label="Filter by badge status" className={layout.statuses}>
                  {badgeStatuses.map(([value, label]) => (
                    <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}
                      className={`${layout.status} ${status === value ? learnerUnderlineState.selected : learnerUnderlineState.idle}`}>
                      {label} <span className="tabular-nums">{statusCounts[value]}</span>
                    </button>
                  ))}
                </div>
                <button ref={filterTrigger} type="button" className={layout.filterToggle} onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} aria-controls={filterId}>
                  <SlidersHorizontal aria-hidden="true" className="size-4" />
                  Filters{additionalFilters > 0 && <span className="tabular-nums text-muted"> ({additionalFilters})</span>}
                </button>
                <div id={filterId} className={layout.filterFields + (filtersOpen ? " flex" : " hidden @min-[650px]/gallery:flex")}>
                  <label className="min-w-0 flex-[1_1_7rem]"><span className="sr-only">Rarity</span>
                    <select value={rarity} onChange={(event) => setRarity(event.target.value as BadgeRarityFilter)} className={layout.select}>
                      <option value="all">All rarities</option>
                      {badgeRarities.map((item) => <option key={item} value={item}>{RARITY_DEFINITIONS[item].label}</option>)}
                    </select>
                  </label>
                  <label className="min-w-0 flex-[1_1_8rem]"><span className="sr-only">Category</span>
                    <select value={category} onChange={(event) => setCategory(event.target.value as BadgeCategoryFilter)} className={layout.select}>
                      <option value="all">All categories</option>
                      {categoryOrder.map((item) => <option key={item} value={item}>{item === "mastery" ? "Mastery" : BADGE_CATEGORIES_METADATA[item].label}</option>)}
                    </select>
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {hasFilters && <button type="button" onClick={clearFilters} className={clearClass}>Clear filters</button>}
                    <button type="button" onClick={dismissFilters} className="min-h-11 rounded-md px-2 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-primary-hover @min-[650px]/gallery:hidden">Done</button>
                  </div>
                </div>
              </div>
            </ScrollReveal>
            {visibleBadges.length ? <div className={layout.galleryGrid}>
              {visibleBadges.map((badge, index) => (
                <StaggerItem key={badge.id} index={index} revealOnFocus preserveShownOnReconfigure>
                  <BadgeCard badge={badge} onSelect={(item) => setSelectedBadgeId(item.id)} />
                </StaggerItem>
              ))}
            </div> : <div className="py-8 text-center">
              <h3 className="text-base font-semibold text-foreground">{badges.length ? "No badges match these filters" : "No badges in the collection yet"}</h3>
              {badges.length > 0 && <p className="mt-1 text-sm text-muted">Try a different status, rarity, or category.</p>}
              {hasFilters && <button type="button" onClick={clearFilters} className={"mt-2 " + clearClass}>Clear filters</button>}
            </div>}
          </section>}
        </>}
        <BadgeDetailsModal badge={selectedBadge} onClose={closeBadgeDetails} collection />
      </div>
    </div>
  );
}
