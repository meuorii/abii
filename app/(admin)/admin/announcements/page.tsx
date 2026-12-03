import { Suspense } from "react";
import { AdminPageHero, AdminPageHeroSkeleton } from "@/components/admin/admin-page-hero";
import { AdminAnnouncements, AnnouncementEditorSkeleton, AnnouncementsSkeleton, AnnouncementsUnavailable } from "@/components/admin/admin-announcements";
import { AnnouncementInputError } from "@/lib/admin/announcement-contract";
import { parseAnnouncementQuery, readAnnouncements } from "@/lib/admin/announcements";
import { getAdminPageAccess } from "@/lib/auth/admin-page-access";
import { announcementDeliveryEnabled } from "@/lib/notifications/announcement-worker";
import { AdminContentMotion } from "@/components/admin/admin-content-motion";

async function AnnouncementData({ params }: { params: Record<string, string | string[] | undefined> }) {
  try {
    const query = parseAnnouncementQuery(params);
    const editing = query.editor === "new" || query.editor === "edit";
    const data = await readAnnouncements(query);
    return <AdminContentMotion routeEntry={false} editorialV2 className="grid min-w-0 gap-5 sm:gap-6">{!editing && <AdminPageHero page="announcements" />}<AdminAnnouncements query={query} data={data} enabled={announcementDeliveryEnabled()} /></AdminContentMotion>;
  } catch (error) {
    const editing = params.editor === "new" || params.editor === "edit";
    return <div className="grid min-w-0 gap-5 sm:gap-6">{!editing && <AdminPageHero page="announcements" />}<AnnouncementsUnavailable message={error instanceof AnnouncementInputError ? error.message : "Announcement storage is unavailable. Reload to try again."} /></div>;
  }
}

export default async function AnnouncementsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if ((await getAdminPageAccess()).status !== 200) return null;
  const params = await searchParams;
  const editing = params.editor === "new" || params.editor === "edit";
  return <div className="admin-refined grid min-w-0 gap-5 sm:gap-6">
    <Suspense fallback={<div className="grid min-w-0 gap-5 sm:gap-6">{!editing && <AdminPageHeroSkeleton />}{editing ? <AnnouncementEditorSkeleton /> : <AnnouncementsSkeleton />}</div>}><AnnouncementData params={params} /></Suspense>
  </div>;
}
