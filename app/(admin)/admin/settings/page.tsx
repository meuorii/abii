import { AdminPageHero } from "@/components/admin/admin-page-hero";
import { AdminSettings } from "@/components/admin/admin-settings";
import { getAdminPageAccess } from "@/lib/auth/admin-page-access";
import { AdminContentMotion } from "@/components/admin/admin-content-motion";

export default async function Page() {
  if ((await getAdminPageAccess()).status !== 200) return null;
  return <div className="grid min-w-0 gap-5 sm:gap-6"><AdminPageHero page="settings" /><AdminContentMotion routeEntry={false} editorialV2><AdminSettings /></AdminContentMotion></div>;
}
