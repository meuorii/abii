import { Suspense } from "react";
import { AdminAnalytics, AnalyticsControls } from "@/components/admin/admin-analytics";
import { AnalyticsSkeleton } from "@/components/admin/admin-analytics-skeleton";
import { AdminPageHero, AdminPageHeroSkeleton } from "@/components/admin/admin-page-hero";
import { readAnalytics } from "@/lib/admin/analytics";
import { precedingWindow, reportingWindow } from "@/lib/admin/reporting";
import { getAdminPageAccess } from "@/lib/auth/admin-page-access";
import { AdminContentMotion } from "@/components/admin/admin-content-motion";

async function AnalyticsData({ period, now }: { period: string; now: Date }) {
  const report = await readAnalytics(period, now);
  const window = reportingWindow(period, now);
  return <AdminContentMotion routeEntry={false} editorialV2 className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHero page="analytics" /><section aria-labelledby="platform-insights" className="grid min-w-0 gap-4"><AnalyticsControls window={window} previous={precedingWindow(window)} /><AdminAnalytics report={report} /></section></AdminContentMotion>;
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ period?: string | string[] }> }) {
  if ((await getAdminPageAccess()).status !== 200) return null;
  const { period } = await searchParams;
  const now = new Date();
  const window = reportingWindow(period, now);
  return (
    <div className="admin-overview-workspace admin-refined grid min-w-0 gap-5 sm:gap-6">
        <Suspense fallback={<div className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHeroSkeleton /><AnalyticsSkeleton controls /></div>}>
          <AnalyticsData period={String(window.days)} now={now} />
        </Suspense>
    </div>
  );
}
