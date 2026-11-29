import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { SkeletonBlock } from "@/components/ui/skeleton";

export type LearnerStatStatus = "default" | "success" | "warning" | "error";

const valueTone: Record<LearnerStatStatus, string> = {
  default: "text-foreground",
  success: "text-success-text",
  warning: "text-warning-text",
  error: "text-error-text",
};

export type LearnerStatCardProps = {
  label: string;
  value: string | number;
  icon: LucideIcon;
  detail?: string;
  progress?: number;
  progressLabel?: string;
  supplementary?: ReactNode;
  headerAction?: ReactNode;
  status?: LearnerStatStatus;
  size?: "default" | "compact";
  className?: string;
  dataTestId?: string;
};

export function LearnerStatCard({ label, value, icon: Icon, detail, progress, progressLabel, supplementary, headerAction, status = "default", size = "default", className = "", dataTestId }: LearnerStatCardProps) {
  const compact = size === "compact";
  const safeProgress = progress === undefined ? undefined : Math.max(0, Math.min(100, progress));

  return <article data-learner-stat-card="" data-testid={dataTestId} className={`flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface ${compact ? "min-h-28 p-3" : "min-h-32 p-3 sm:min-h-36 sm:p-4"} ${className}`}>
    <div data-stat-header="" className={`flex min-h-11 min-w-0 items-center gap-2 sm:min-h-[52px] ${compact ? "sm:min-h-11" : ""}`}>
      <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-xl bg-secondary-surface text-primary ${compact ? "size-7" : "size-8 sm:size-9"}`}><Icon className={compact ? "size-4" : "size-4 sm:size-[18px]"} /></span>
      <p className={`min-w-0 flex-1 break-words font-semibold leading-4 text-muted ${compact ? "text-xs" : "text-xs sm:text-sm"}`}>{label}</p>
      {headerAction}
    </div>
    <p data-stat-value="" className={`mt-1 break-words text-2xl font-bold leading-7 tabular-nums ${compact ? "sm:text-2xl" : "sm:text-[28px] sm:leading-8"} ${valueTone[status]}`}>{value}</p>
    {detail && <p data-stat-detail="" className="mt-1 min-h-8 break-words text-xs leading-4 text-muted">{detail}</p>}
    {safeProgress !== undefined && <div className="mt-auto pt-2">
      <div role="progressbar" aria-label={progressLabel ?? `${label} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={safeProgress} className="h-1.5 overflow-hidden rounded-full bg-secondary-surface"><div className="h-full rounded-full bg-primary" style={{ width: `${safeProgress}%` }} /></div>
      <p className="mt-1 text-xs leading-4 text-muted">{safeProgress}% complete</p>
    </div>}
    {supplementary}
  </article>;
}

export function LearnerStatCardSkeleton({ size = "default", detail = true, progress = false, supplementary = false, headerAction = false, className = "" }: { size?: "default" | "compact"; detail?: boolean; progress?: boolean; supplementary?: boolean | "mastery"; headerAction?: boolean; className?: string }) {
  const compact = size === "compact";
  return <div data-learner-stat-card-skeleton="" aria-hidden="true" className={`flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface ${compact ? "min-h-28 p-3" : "min-h-32 p-3 sm:min-h-36 sm:p-4"} ${className}`}>
    <div className={`flex min-h-11 items-center gap-2 sm:min-h-[52px] ${compact ? "sm:min-h-11" : ""}`}><SkeletonBlock className={`shrink-0 rounded-xl ${compact ? "size-7" : "size-8 sm:size-9"}`} /><SkeletonBlock className="h-3 w-24 max-w-[65%]" />{headerAction && <SkeletonBlock className="size-8 shrink-0 rounded-lg" />}</div>
    <SkeletonBlock className="mt-1 h-7 w-16" />
    {detail && <div className="mt-1 min-h-8"><SkeletonBlock className="h-3 w-28 max-w-[75%]" /></div>}
    {progress && <div className="mt-auto pt-2"><SkeletonBlock className="h-1.5 w-full rounded-full" /><SkeletonBlock className="mt-1 h-3 w-16" /></div>}
    {supplementary === "mastery" ? <div className="mt-3 flex flex-wrap gap-1">{[0, 1, 2, 3].map(item => <SkeletonBlock key={item} className="size-6 rounded-full" />)}</div> : supplementary && <div className="mt-3 space-y-2"><SkeletonBlock className="h-3 w-3/4" /><SkeletonBlock className="h-3 w-1/2" /></div>}
  </div>;
}
