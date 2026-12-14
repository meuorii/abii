import { Check } from "lucide-react";
import { SkeletonBlock } from "@/components/ui/skeleton";
import { actions, utility } from "./layout";

export const fileSteps = ["Upload", "Generate", "Review", "Save"];
export const pasteSteps = ["Paste", "Review", "Save"];
const row = "grid gap-1 rounded-2xl bg-surface p-2";
const cell = "flex min-h-12 min-w-0 flex-wrap items-center justify-center gap-x-2 rounded-xl px-1 py-2 text-center text-xs wrap-anywhere sm:text-sm";

export function WorkflowSteps({ paste, active, loading = false }: { paste?: boolean; active: number; loading?: boolean }) {
  return <ol aria-label="Import steps" aria-hidden={loading || undefined}
    className={row + (paste ? " grid-cols-3" : " grid-cols-4")}>
    {(paste ? pasteSteps : fileSteps).map((label, i) =>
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

export const processingGrid = "grid grid-cols-2 gap-1 border-y border-border @[32rem]:grid-cols-4";

export function ProcessingSkeleton() {
  return <section aria-busy="true" aria-label="Checking import" className={utility}>
    <SkeletonBlock className="h-7 w-52 max-w-full rounded-lg" />
    <SkeletonBlock className="h-5 w-40 rounded" />
    <div className={processingGrid}>
      {fileSteps.map(label => <div key={label} className="grid min-h-24 content-center justify-items-center gap-2">
        <SkeletonBlock className="size-4 rounded" /><SkeletonBlock className="h-4 w-14 rounded" />
      </div>)}
    </div>
    <div className={actions}><SkeletonBlock className="h-11 w-full rounded-lg @[32rem]:w-32" /></div>
  </section>;
}
