import { progressEditorial } from "./progress-layout";

type MasteryProgressBarProps = {
  progress: number;
  label?: string;
  ariaLabel?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  showSummary?: boolean;
  variant?: "default" | "review-summary" | "progress-row";
};

export const reviewMasteryGeometry = {
  header: "flex min-w-0 items-center justify-between gap-3",
  percentage: "text-2xl leading-none @[60rem]/review:text-[32px]",
  track: "h-1.5 w-full @[40rem]/review:h-2",
};

export function MasteryProgressBar({
  progress,
  label = "Mastery",
  ariaLabel,
  size = "sm",
  className = "",
  showSummary = true,
  variant = "default",
}: MasteryProgressBarProps) {
  const percentage = Math.max(0, Math.min(100, Math.round(progress)));
  const editorial = variant === "review-summary";
  const progressRow = variant === "progress-row";
  const barHeight = editorial ? reviewMasteryGeometry.track : size === "lg" ? "h-2.5" : size === "md" ? "h-2" : "h-1.5";
  const track = progressRow ? progressEditorial.track : `${barHeight} overflow-hidden rounded-full bg-border`;

  return (
    <div className={`min-w-0 ${className}`}>
      {showSummary && (editorial ? <div className={reviewMasteryGeometry.header}>
        <h3 className="text-base font-semibold text-foreground">{label}</h3>
        <span aria-hidden="true" className={`${reviewMasteryGeometry.percentage} shrink-0 font-semibold tabular-nums text-foreground`}>{percentage}%</span>
      </div> : <div className={reviewMasteryGeometry.header}>
        <span className="truncate text-xs font-semibold text-muted">{label}</span>
        <span className="shrink-0 text-sm font-bold tabular-nums text-foreground">{percentage}%</span>
      </div>)}
      <div
        className={`${showSummary ? (editorial ? "mt-3" : "mt-2") : ""} ${track}`}
        role="progressbar"
        aria-label={ariaLabel ?? `${label} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
        aria-valuetext={`${percentage}%`}
      >
        <div
          className={`h-full rounded-full bg-primary transition-[width] ${editorial || progressRow ? "duration-240" : "duration-500"} ease-out motion-reduce:transition-none`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
