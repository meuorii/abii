"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Award, Check, RotateCw } from "lucide-react";
import { BADGE_CATALOG, BADGE_CATEGORIES_METADATA } from "@/lib/badges/catalog";
import { RARITY_DEFINITIONS } from "@/lib/badges/images";
import { BadgeCard } from "./badge-card";
import { BadgeDetailsModal } from "./badge-details-modal";
import { RarityIndicator } from "./rarity-indicator";
import type { BadgePageData, BadgePageItem } from "./types";
import type { BadgeCategory, BadgeRarity } from "@/lib/badges/types";
import { countBadgeStatuses, filterBadges, type BadgeCategoryFilter, type BadgeRarityFilter, type BadgeStatusFilter } from "./filtering";
import { subscribeToAchievementActivity } from "@/lib/badges/client-sync";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import type { EChartsOption } from "echarts";
import { LearnerEChart } from "@/components/charts/learner-echart";
import { learnerChartColors } from "@/components/charts/learner-chart-colors";

type StatusFilter = BadgeStatusFilter;
type RarityFilter = BadgeRarityFilter;
type CategoryFilter = BadgeCategoryFilter;

const rarityOrder: BadgeRarity[] = ["common", "uncommon", "rare", "legendary"];
const categoryOrder: BadgeCategory[] = Array.from(new Set(BADGE_CATALOG.map((badge) => badge.category)));
const EMPTY_BADGES: BadgePageItem[] = [];

function Statistics({ badges }: { badges: BadgePageItem[] }) {
  const total = badges.length;
  const unlocked = badges.filter((badge) => badge.unlocked).length;
  const locked = total - unlocked;
  const percent = total ? Math.round((unlocked / total) * 100) : 0;
  const stats = [
    { label: "Total Badges", value: total, icon: Award, detail: "in the collection" },
    { label: "Unlocked", value: unlocked, icon: Check, detail: "earned and verified" },
    { label: "Locked", value: locked, icon: AlertCircle, detail: "still to discover" },
    { label: "Collection", value: `${percent}%`, icon: Award, detail: "complete so far" },
  ];
  return <section aria-label="Achievement overview"><StaggerContainer className="grid auto-rows-fr grid-cols-1 items-stretch gap-3 min-[380px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
    {stats.map(({ label, value, icon: Icon, detail }, index) => <StaggerItem key={label} index={index} className="h-full min-w-0">
      <div className="flex h-32 min-w-0 flex-col rounded-2xl border border-border bg-surface p-3.5 sm:p-4">
        <div className="flex min-h-8 min-w-0 items-center gap-2 text-primary"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-secondary-surface"><Icon aria-hidden="true" className="h-4 w-4" /></span><p className="min-w-0 text-xs font-semibold leading-4 text-muted sm:text-sm">{label}</p></div>
        <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-foreground sm:text-3xl">{value}</p>
        <p className="mt-auto pt-1.5 text-[11px] leading-4 text-muted sm:text-xs">{detail}</p>
      </div>
    </StaggerItem>)}
  </StaggerContainer></section>;
}

function CollectionProgress({ badges }: { badges: BadgePageItem[] }) {
  const total = badges.length;
  const unlocked = badges.filter((badge) => badge.unlocked).length;
  const locked = total - unlocked;
  const percent = total ? Math.round((unlocked / total) * 100) : 0;
  const option = useMemo<EChartsOption>(() => ({ color: [learnerChartColors.primary, learnerChartColors.remaining], tooltip: { trigger: "item", formatter: "{b}: {c}" }, series: [{ type: "pie", radius: ["64%", "84%"], center: ["50%", "50%"], label: { show: false }, itemStyle: { borderColor: "#FFFFFF", borderWidth: 3 }, data: [{ name: "Unlocked", value: unlocked }, { name: "Locked", value: locked }] }], graphic: [{ type: "text", left: "center", top: "middle", style: { text: `${percent}%`, fill: learnerChartColors.foreground, font: "700 26px Onest, sans-serif", textAlign: "center", textVerticalAlign: "middle" } }] }), [locked, percent, unlocked]);
  return <section className="h-full rounded-2xl border border-border bg-background p-4 sm:p-5" aria-labelledby="collection-progress-title">
    <h2 id="collection-progress-title" className="text-base font-bold text-foreground sm:text-lg">Collection Progress</h2><p className="mt-1 text-xs text-muted sm:text-sm">Every step forward adds to your collection.</p>
    <div className="mt-2 grid min-w-0 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-1">
      <LearnerEChart option={option} label={`${percent}% of badges unlocked; ${unlocked} of ${total} badges`} className="h-40" />
      <div className="space-y-3 text-sm"><p className="font-bold tabular-nums text-primary">{unlocked} of {total} badges · {percent}%</p><p className="text-xs leading-5 text-muted">{locked} {locked === 1 ? "achievement remains" : "achievements remain"} in your collection.</p><div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted"><span><span className="mr-1.5 inline-block size-2 rounded-full bg-primary"/>Unlocked</span><span><span className="mr-1.5 inline-block size-2 rounded-full bg-secondary-surface"/>Locked</span></div></div>
    </div>
  </section>;
}

function RarityOverview({ badges }: { badges: BadgePageItem[] }) {
  return <section aria-label="Badge rarity overview" className="h-full rounded-2xl border border-border bg-surface p-4 sm:p-5">
    <ScrollReveal className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-base font-bold text-foreground">Rarity Collection</h2><p className="mt-1 text-xs text-muted">Earn badges at every rarity level.</p></div></ScrollReveal>
    <StaggerContainer className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3" stagger={0.1}>
      {rarityOrder.map((rarity) => {
        const group = badges.filter((badge) => badge.rarity === rarity);
        const earned = group.filter((badge) => badge.unlocked).length;
        const progress = group.length ? Math.round(earned / group.length * 100) : 0;
        return <StaggerItem key={rarity} index={rarityOrder.indexOf(rarity)} className="flex min-w-0 flex-col justify-center gap-2 rounded-xl bg-background p-2.5 sm:p-3">
          <div className="flex min-w-0 items-center justify-between gap-1"><RarityIndicator rarity={rarity} size="md" /><span className="shrink-0 text-xs font-bold tabular-nums text-muted">{earned}/{group.length}</span></div>
          <p className="truncate text-xs font-semibold text-foreground">{RARITY_DEFINITIONS[rarity].label}</p><div role="progressbar" aria-label={`${RARITY_DEFINITIONS[rarity].label} badges`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-1.5 overflow-hidden rounded-full bg-secondary-surface"><div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} /></div>
        </StaggerItem>;
      })}
    </StaggerContainer>
  </section>;
}

export function BadgesPage({ initialData, initialError = false }: { initialData: BadgePageData | null; initialError?: boolean }) {
  const [data, setData] = useState<BadgePageData | null>(initialData);
  const [error, setError] = useState(initialError);
  const [retrying, setRetrying] = useState(false);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [rarity, setRarity] = useState<RarityFilter>("all");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [selectedBadgeId, setSelectedBadgeId] = useState<BadgePageItem["id"] | null>(null);

  const badges = data?.badges ?? EMPTY_BADGES;
  const selectedBadge = selectedBadgeId ? badges.find((badge) => badge.id === selectedBadgeId) ?? null : null;
  const statusCounts = useMemo(() => countBadgeStatuses(badges, rarity, category), [badges, rarity, category]);
  const visibleBadges = useMemo(() => filterBadges(badges, status, rarity, category), [badges, status, rarity, category]);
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

  useEffect(() => {
    return subscribeToAchievementActivity(() => { void refresh(); });
  }, [refresh]);

  useEffect(() => {
    if (initialData) setData(initialData);
    setError(initialError);
  }, [initialData, initialError]);

  function retry() { void refresh(); }

  const hasFilters = status !== "all" || rarity !== "all" || category !== "all";
  const clearFilters = () => { setStatus("all"); setRarity("all"); setCategory("all"); };

  return <div className="space-y-5">
    {error || !data ? <section role="alert" className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[.16em] text-primary">A little hiccup</p>
      <h2 className="mt-2 text-xl font-semibold text-foreground">Your achievements couldn&apos;t load.</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-muted">Please try again. Your earned badges and learning progress are saved to your account.</p>
      <button type="button" disabled={retrying} onClick={() => void retry()} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60">{retrying ? <RotateCw aria-hidden="true" className="h-4 w-4 animate-spin" /> : <RotateCw aria-hidden="true" className="h-4 w-4" />}{retrying ? "Trying again…" : "Try again"}</button>
    </section> : <>
      <Statistics badges={badges} />
      <div className="grid min-w-0 items-stretch gap-3 xl:grid-cols-12 xl:gap-4"><div className="min-w-0 xl:col-span-5"><ScrollReveal className="h-full"><CollectionProgress badges={badges} /></ScrollReveal></div><div className="min-w-0 xl:col-span-7"><RarityOverview badges={badges} /></div></div>

      <section aria-labelledby="badge-collection-title" className="space-y-4">
        <ScrollReveal className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-[.13em] text-primary">YOUR COLLECTION</p><h2 id="badge-collection-title" className="mt-1 text-xl font-bold text-foreground sm:text-2xl">Achievement Badges</h2></div>
          <p aria-live="polite" className="text-xs font-semibold text-muted">Showing {visibleBadges.length} of {badges.length} badges</p>
        </ScrollReveal>

        <ScrollReveal className="space-y-4 rounded-2xl border border-border bg-surface p-3.5 sm:p-4">
          <fieldset>
            <legend className="mb-2 text-xs font-bold text-muted">Status</legend>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by badge status">
              {(["all", "unlocked", "locked"] as const).map((value) => <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)} className={`min-h-10 rounded-full border px-3.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2 ${status === value ? "border-primary bg-secondary-surface text-primary" : "border-border bg-surface text-muted hover:bg-background"}`}>{value === "all" ? "All" : value === "unlocked" ? "Unlocked" : "Locked"}<span className="ml-1.5 tabular-nums opacity-75">{statusCounts[value]}</span></button>)}
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block min-w-0"><span className="mb-1.5 block text-xs font-bold text-muted">Rarity</span><select value={rarity} onChange={(event) => setRarity(event.target.value as RarityFilter)} className="min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary-hover/20"><option value="all">All Rarities</option>{rarityOrder.map((item) => <option key={item} value={item}>{RARITY_DEFINITIONS[item].label}</option>)}</select></label>
            <label className="block min-w-0"><span className="mb-1.5 block text-xs font-bold text-muted">Category</span><select value={category} onChange={(event) => setCategory(event.target.value as CategoryFilter)} className="min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary-hover/20"><option value="all">All Categories</option>{categoryOrder.map((item) => <option key={item} value={item}>{item === "mastery" ? "Mastery" : BADGE_CATEGORIES_METADATA[item].label}</option>)}</select></label>
          </div>
        </ScrollReveal>

        {visibleBadges.length ? <StaggerContainer stagger={0.055} className="grid min-w-0 grid-cols-1 items-stretch gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
          {visibleBadges.map((badge, index) => <StaggerItem key={badge.id} index={index} className="h-full w-full min-w-0"><BadgeCard badge={badge} onSelect={(item) => setSelectedBadgeId(item.id)} /></StaggerItem>)}
        </StaggerContainer> : <div className="rounded-2xl border border-dashed border-border bg-background px-4 py-10 text-center">
          <h3 className="text-base font-bold text-foreground">No badges match these filters</h3><p className="mt-1 text-sm text-muted">Try a different status, rarity, or category.</p>
          {hasFilters && <button type="button" onClick={clearFilters} className="mt-4 min-h-10 rounded-xl px-4 text-sm font-bold text-primary underline decoration-primary underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">Clear filters</button>}
        </div>}
      </section>
    </>}
    <BadgeDetailsModal badge={selectedBadge} onClose={() => setSelectedBadgeId(null)} />
  </div>;
}
