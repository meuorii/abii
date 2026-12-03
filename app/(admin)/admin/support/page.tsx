import { Suspense } from "react";
import { AdminPageHero, AdminPageHeroSkeleton } from "@/components/admin/admin-page-hero";
import { AdminSupport, SupportSkeleton } from "@/components/admin/admin-support";
import { parseSupportQuery, readSupportTickets } from "@/lib/admin/support";
import { getAdminPageAccess } from "@/lib/auth/admin-page-access";
import { AdminContentMotion } from "@/components/admin/admin-content-motion";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if ((await getAdminPageAccess()).status !== 200) return null;
  let query;
  try { query = parseSupportQuery(await searchParams); }
  catch { return <div className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHero page="support" /><p role="alert" className="rounded-xl border border-border bg-white p-4 text-sm text-muted">Support storage is unavailable. Reload to try again.</p></div>; }
  return <div className="grid min-w-0 gap-5 sm:gap-6"><Suspense fallback={<div className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHeroSkeleton /><SupportSkeleton /></div>}><SupportReport query={query} /></Suspense></div>;
}

async function SupportReport({ query }: { query: ReturnType<typeof parseSupportQuery> }) {
  try { return <AdminContentMotion routeEntry={false} editorialV2 className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHero page="support" /><AdminSupport query={query} data={await readSupportTickets(query)} /></AdminContentMotion>; }
  catch { return <div className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHero page="support" /><p role="alert" className="rounded-xl border border-border bg-white p-4 text-sm text-muted">Support storage is unavailable. Reload to try again.</p></div>; }
}
