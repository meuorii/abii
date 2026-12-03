import { Suspense } from "react";
import { AdminPageHero, AdminPageHeroSkeleton } from "@/components/admin/admin-page-hero";
import { AdminSecurity, SecurityControls, SecurityError, SecuritySkeleton } from "@/components/admin/admin-security";
import { parseSecurityQuery, readSecurity, SecurityQueryError, type SecurityQuery } from "@/lib/admin/security";
import { getAdminPageAccess } from "@/lib/auth/admin-page-access";
import { securityCollectionEnabled } from "@/lib/auth/security-evidence";
import { measureServerOperation } from "@/lib/performance/server-timing";
import { AdminContentMotion } from "@/components/admin/admin-content-motion";

async function SecurityData({ query }: { query: SecurityQuery }) {
  try {
    const report = await measureServerOperation("security report", () => readSecurity(query));
    return <AdminContentMotion routeEntry={false} editorialV2 className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHero page="security" /><section aria-labelledby="security-overview" className="grid min-w-0 gap-4"><SecurityControls query={query} /><AdminSecurity report={report} collecting={securityCollectionEnabled()} /></section></AdminContentMotion>;
  } catch (error) {
    return <div className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHero page="security" /><SecurityError message={error instanceof SecurityQueryError ? error.message : "Security evidence could not be loaded."} /></div>;
  }
}

export default async function SecurityPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if ((await measureServerOperation("admin security authorization", () => getAdminPageAccess())).status !== 200) return null;
  const params = await searchParams;
  let query: SecurityQuery;
  try { query = parseSecurityQuery(params); }
  catch (error) {
    return <div className="grid min-w-0 gap-5"><AdminPageHero page="security" /><SecurityError message={error instanceof SecurityQueryError ? error.message : "Invalid security filters."} /></div>;
  }
  return <div className="admin-refined grid min-w-0 gap-5 sm:gap-6">
    <Suspense fallback={<div className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHeroSkeleton /><SecuritySkeleton controls /></div>}><SecurityData query={query} /></Suspense>
  </div>;
}
