import { Check } from "lucide-react";
import { SkeletonBlock } from "@/components/ui/skeleton";



export const pasteSteps = ["Paste", "Review", "Save"];
const row = "grid gap-1 rounded-2xl bg-surface p-2";
const cell = "flex min-h-12 min-w-0 flex-wrap items-center justify-center gap-x-2 rounded-xl px-1 py-2 text-center text-xs wrap-anywhere sm:text-sm";

export function WorkflowSteps({ active, loading = false }: { paste?: boolean; active: number; loading?: boolean }) {
  return <ol aria-label="Import steps" aria-hidden={loading || undefined}
    className={row + " grid-cols-3"}>
    {pasteSteps.map((label, i) =>
      <li key={label} aria-current={!loading && active === i ? "step" : undefined}
        className={cell + (active === i ? " bg-secondary-surface font-semibold text-foreground" : " text-muted")}>
        {loading ? <SkeletonBlock className="h-4 w-16 max-w-full rounded" /> : <>
          {i < active
            ? <><Check aria-hidden="true" className="size-4" /><span className="sr-only">Completed</span></>
            : <span aria-hidden="true" className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>}
          {label}
        </>}
      </li>
    )}
  </ol>;
}
