import { redirect } from "next/navigation";
import { getAdminPageAccess } from "@/lib/auth/admin-page-access";
export default async function SmartImportSettingsPage() {
  if ((await getAdminPageAccess()).status !== 200) return null;
  redirect("/admin/settings");
}
