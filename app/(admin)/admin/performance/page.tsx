import { Suspense } from "react";
import { AdminPerformance, PerformanceControls, PerformanceSkeleton } from "@/components/admin/admin-performance";
import { AdminPageHero } from "@/components/admin/admin-page-hero";
import { readPerformance } from "@/lib/admin/performance";
import { getAdminPageAccess } from "@/lib/auth/admin-page-access";
import { monitoringWindow } from "@/lib/performance/monitoring";
import { AdminContentMotion } from "@/components/admin/admin-content-motion";

async function PerformanceData({ period, now }: { period: string; now: Date }) {
  return <AdminContentMotion routeEntry={false} editorialV2><AdminPerformance report={await readPerformance(period, now)} /></AdminContentMotion>;
}

export default async function PerformancePage({ searchParams }: { searchParams: Promise<{ period?: string | string[] }> }) {
  if ((await getAdminPageAccess()).status !== 200) return null;
  const { period } = await searchParams;
  const now = new Date();
  const window = monitoringWindow(period, now);
  return (
    <div className="admin-overview-workspace admin-refined grid min-w-0 gap-5 sm:gap-6">
      <AdminPageHero page="performance" />
      <section aria-labelledby="system-monitoring" className="grid min-w-0 gap-4">
        <PerformanceControls window={window} />
        <Suspense fallback={<PerformanceSkeleton />}>
          <PerformanceData period={window.period} now={now} />
        </Suspense>
      </section>
    </div>
  );
}
