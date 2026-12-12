import { AdminContentMotion } from "@/components/admin/admin-content-motion";
import { SmartImportSettings } from "@/components/admin/smart-import-settings";
import { getAdminPageAccess } from "@/lib/auth/admin-page-access";

export default async function SmartImportSettingsPage() {
  if ((await getAdminPageAccess()).status !== 200) return null;
  return <AdminContentMotion routeEntry={false} editorialV2 className="grid min-w-0 gap-5 sm:gap-6">
    <SmartImportSettings />
  </AdminContentMotion>;
}
