import { Suspense } from "react";
import { AdminPageHero, AdminPageHeroSkeleton } from "@/components/admin/admin-page-hero";
import { AdminOverview, OverviewSkeleton } from "@/components/admin/admin-overview";
import { getAdminPageAccess } from "@/lib/auth/admin-page-access";
import { readOverview } from "@/lib/admin/overview";
import { AdminContentMotion } from "@/components/admin/admin-content-motion";

async function OverviewData({ period }: { period: string | string[] | undefined }) {
  return <AdminContentMotion routeEntry={false} editorialV2 className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHero page="overview" /><AdminOverview report={await readOverview(period)} /></AdminContentMotion>;
}

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ period?: string | string[] }> }) {
  if ((await getAdminPageAccess()).status !== 200) return null;
  const { period } = await searchParams;
  return (
    <div className="admin-overview-workspace grid min-w-0 gap-5 sm:gap-6">
      <Suspense fallback={<div className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHeroSkeleton /><OverviewSkeleton /></div>}>
        <OverviewData period={period} />
      </Suspense>
    </div>
  );
}
