"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { EChartsOption } from "echarts";
import { buildStudyActivity, formatStudyDate } from "@/components/charts/learning-activity-options";
import { LearnerEChart } from "@/components/charts/learner-echart";
import { learnerChartColors } from "@/components/charts/learner-chart-colors";
import { learnerChartTooltip } from "@/components/charts/learner-chart-tooltip";
import { progressFocus, progressLayout as layout } from "./progress-layout";
import type { ProgressPayload } from "./progress-types";

const ranges = [7, 30, 90] as const;
const number = new Intl.NumberFormat("en-US");

export function formatProgressNumber(value: number | null) {
  return value === null ? "—" : number.format(value);
}

function Metric({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="grid min-w-0 content-start gap-2">
    <dt className={layout.copy}>{label}</dt>
    <dd className={layout.metricValue}>{value}</dd>
    {note && <dd className={layout.copy}>{note}</dd>}
  </div>;
}

function LifetimeStatistics({ summary }: { summary: ProgressPayload["summary"] }) {
  return <details className="group rounded-xl bg-background motion-safe:[interpolate-size:allow-keywords] motion-safe:[&::details-content]:overflow-clip motion-safe:[&::details-content]:transition-[block-size,content-visibility] motion-safe:[&::details-content]:duration-200 motion-safe:[&::details-content]:[transition-behavior:allow-discrete] motion-safe:[&:not([open])::details-content]:[block-size:0] motion-safe:[&[open]::details-content]:[block-size:auto]">
    <summary className={layout.disclosure + " flex cursor-pointer list-none items-center justify-between gap-3 hover:bg-surface-hover active:bg-secondary-surface [&::-webkit-details-marker]:hidden " + progressFocus}>
      Lifetime statistics
      <ChevronDown className="size-4 shrink-0 text-muted group-open:rotate-180 motion-safe:transition-transform motion-safe:duration-200" aria-hidden="true" />
    </summary>
    <div className="grid gap-3 px-4 pb-4 pt-2">
      <dl className={layout.metricPair}>
        <Metric label="Answer attempts" value={formatProgressNumber(summary.totalReviews)} />
        <Metric label="Completed sessions" value={formatProgressNumber(summary.sessions)} />
      </dl>
      <p className={layout.copy}>Totals reflect all available recorded history across study periods.</p>
    </div>
  </details>;
}

export function OverallMastery({ summary }: { summary: ProgressPayload["summary"] }) {
  const [chartFailed, setChartFailed] = useState(false);
  const { completedRequirements, totalRequirements, masteryProgress } = summary;
  const available = completedRequirements !== null && totalRequirements !== null && masteryProgress !== null;
  const hasRequirements = available && totalRequirements > 0;
  const option = useMemo<EChartsOption | null>(() => hasRequirements ? {
    color: [learnerChartColors.primary, learnerChartColors.remaining],
    tooltip: { ...learnerChartTooltip, trigger: "item", formatter: "{b}: {c}" },
    series: [{
      name: "Mastery requirements", type: "pie", radius: ["76%", "98%"], center: ["50%", "50%"],
      label: { show: false }, emphasis: { scale: false },
      data: [{ name: "Completed requirements", value: completedRequirements }, { name: "Remaining requirements", value: Math.max(0, totalRequirements - completedRequirements) }],
    }],
  } : null, [completedRequirements, hasRequirements, totalRequirements]);
  const requirementLabel = available ? formatProgressNumber(completedRequirements) + " of " + formatProgressNumber(totalRequirements) + " learning requirements completed" : "";

  return <>
    {option && !chartFailed ? <div className={layout.donutGroup}>
      <div className={layout.donut}>
        <LearnerEChart option={option} label="Overall mastery requirements chart" className="h-full" onError={() => setChartFailed(true)} />
        <div className="pointer-events-none absolute inset-0 grid content-center justify-items-center gap-2 text-center">
          <span className={layout.metricValue}>{masteryProgress}%</span>
          <span className="text-sm leading-5 text-muted">Overall mastery</span>
        </div>
      </div>
      <p className={layout.copy}>{requirementLabel}</p>
    </div> : <div className="grid gap-2 rounded-xl bg-background p-4">
      <h3 className={layout.title}>Overall mastery{hasRequirements && " · " + masteryProgress + "%"}</h3>
      <p className={layout.copy}>{hasRequirements ? requirementLabel : available ? "No mastery requirements apply to your library yet." : "Mastery data is unavailable."}</p>
      {chartFailed && <p role="status" className={layout.copy}>The mastery chart is unavailable.</p>}
    </div>}
    <dl className={layout.metricPair + " " + layout.divider}>
      <Metric label="Fully mastered cards" value={summary.masteredCards === null || summary.totalCards === null ? "—" : formatProgressNumber(summary.masteredCards) + "/" + formatProgressNumber(summary.totalCards)} note="Across your library" />
      <Metric label="Overall accuracy" value={summary.accuracy === null ? "—" : summary.accuracy + "%"} note={summary.accuracy === null ? "No recorded accuracy" : "Recorded answers"} />
    </dl>
    <LifetimeStatistics summary={summary} />
  </>;
}

function PeriodControls({ range, onChange }: { range: typeof ranges[number]; onChange: (value: typeof ranges[number]) => void }) {
  return <div role="group" aria-label="Study activity period" className={layout.periods}>
    {ranges.map((days) => <button key={days} type="button" aria-pressed={range === days} onClick={() => onChange(days)}
      className={layout.period + " " + progressFocus + (range === days ? " bg-secondary-surface text-foreground" : " text-muted hover:bg-surface active:bg-secondary-surface")}>{days} days</button>)}
  </div>;
}

export function StudyActivity({ points, heading }: { points: ProgressPayload["activity"]; heading: React.ReactNode }) {
  const [range, setRange] = useState<typeof ranges[number]>(7);
  const [chartFailed, setChartFailed] = useState(false);
  const { data, totals, option } = useMemo(() => buildStudyActivity(points ?? [], range), [points, range]);
  const available = data.length > 0;
  return <>
    <div className={layout.header}>{heading}<PeriodControls range={range} onChange={setRange} /></div>
    <dl className={layout.metricPair} aria-live="polite" aria-atomic="true">
      <Metric label="Answer attempts" value={formatProgressNumber(available ? totals.attempts : null)} />
      <Metric label="Completed sessions" value={formatProgressNumber(available ? totals.sessions : null)} />
    </dl>
    <div className="grid min-w-0 gap-3">
      {available && !chartFailed
        ? <LearnerEChart option={option} label={"Answer attempts and completed sessions for the last " + range + " days. Daily values follow."} className={layout.plot} animateUpdates={false} onError={() => setChartFailed(true)} />
        : <div className={layout.plot + " grid place-items-center rounded-xl bg-background p-4 text-center"}><p className={layout.copy} role="status">{available ? "The chart is unavailable. Daily activity values are available below." : "Study activity is unavailable for this period."}</p></div>}
      <div className={layout.legend}>
        <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="w-5 border-t-2 border-primary" />Answer attempts</span>
        <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="w-5 border-t-2 border-dashed border-primary-active" />Completed sessions</span>
      </div>
      {available && totals.attempts === 0 && totals.sessions === 0 && <p className={layout.copy}>No study activity was recorded in this period.</p>}
      {available && <details className="group min-w-0 rounded-xl bg-background">
        <summary className={layout.disclosure + " flex cursor-pointer list-none items-center justify-between gap-3 hover:bg-surface-hover [&::-webkit-details-marker]:hidden " + progressFocus}>
          Daily activity data
          <ChevronDown className="size-4 shrink-0 text-muted group-open:rotate-180" aria-hidden="true" />
        </summary>
        <table className="w-full table-fixed text-left text-xs leading-5 text-muted">
          <caption className="sr-only">Recorded activity for the last {range} days</caption>
          <thead><tr>{["Date", "Answer attempts", "Completed sessions"].map((label) => <th key={label} scope="col" className="px-2 py-2">{label}</th>)}</tr></thead>
          <tbody>{data.map((day) => <tr key={day.date} className="border-t border-border">
            <th scope="row" className="px-2 py-2 font-medium"><time dateTime={day.date}>{formatStudyDate(day.date, { dateStyle: "medium" })}</time></th>
            <td className="px-2 py-2 tabular-nums">{formatProgressNumber(day.cards)}</td>
            <td className="px-2 py-2 tabular-nums">{formatProgressNumber(day.sessions)}</td>
          </tr>)}</tbody>
        </table>
      </details>}
    </div>
  </>;
}
