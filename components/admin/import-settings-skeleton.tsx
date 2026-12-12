import { SkeletonBlock, SkeletonRegion } from "@/components/ui/skeleton";
import { limitKeys } from "@/lib/smart-import/limits";
import { AdminPageHeroSkeleton } from "./admin-page-hero";

export const settingsSplit = "grid min-w-0 items-stretch gap-5 @min-[800px]/import:grid-cols-2";
export const settingsActions = "flex min-w-0 flex-col gap-3 sm:flex-row-reverse";

export function ImportSettingsSkeleton() {
  return <SkeletonRegion label="Loading Smart Import settings" className="@container/import grid min-w-0 gap-5 sm:gap-6">
    <SkeletonBlock className="h-11 w-24 rounded-xl" />
    <AdminPageHeroSkeleton />
    <div className="grid min-w-0 gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <SkeletonBlock className="h-6 w-32 rounded" />
      <div className="flex min-w-0 items-center justify-between gap-3">
        <SkeletonBlock className="h-11 w-3/4 rounded" />
        <SkeletonBlock className="h-7 w-12 shrink-0 rounded-full" />
      </div>
      <SkeletonBlock className="h-14 w-2/3 rounded" />
    </div>
    <div className={settingsSplit}>
      {["limits", "usage"].map(section => <div key={section} className="grid min-w-0 content-start gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <SkeletonBlock className="mb-2 h-7 w-1/2 rounded" />
        {limitKeys.map(key => <div key={key} className="flex min-h-11 min-w-0 items-center justify-between gap-3">
          <SkeletonBlock className="h-5 w-1/2 rounded" />
          <SkeletonBlock className={section === "limits" ? "h-11 w-24 rounded-lg" : "h-6 w-14 rounded"} />
        </div>)}
        <SkeletonBlock className="mt-1 h-6 w-4/5 rounded" />
      </div>)}
    </div>
    <div className={settingsActions}>
      <SkeletonBlock className="h-11 rounded-xl sm:w-48" />
      <SkeletonBlock className="h-11 rounded-xl sm:w-36" />
    </div>
  </SkeletonRegion>;
}
