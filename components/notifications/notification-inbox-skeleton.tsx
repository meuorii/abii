import { SkeletonBlock, SkeletonRegion } from "@/components/ui/skeleton";
import { LearnerPaginationSkeleton } from "@/components/ui/learner-pagination";
import { NOTIFICATION_FILTERS } from "./notification-display";
import { NOTIFICATION_PAGE_SIZE, notificationLayout as layout } from "./notification-layout";

export function NotificationItemSkeleton({ compact = false }: { compact?: boolean }) {
  return <div aria-hidden="true" className={layout.row + " " + (compact ? layout.compactRow : layout.inboxRow)}>
    <SkeletonBlock className={compact ? layout.compactIcon : layout.inboxIcon} />
    <div className="min-w-0">
      <SkeletonBlock className={(compact ? "text-sm" : layout.inboxTitle) + " h-[1.375em] w-3/4 max-w-72 rounded"} />
      <div className={layout.message}>
        <SkeletonBlock className="h-4 w-full rounded" />
        <SkeletonBlock className="mt-1 h-4 w-2/3 rounded" />
      </div>
      <div className={layout.metadata}><SkeletonBlock className="h-3 w-24 max-w-full rounded" /></div>
    </div>
    <div className={layout.indicator}><SkeletonBlock className={compact ? layout.compactDot : layout.inboxDot} /></div>
  </div>;
}

export function NotificationRowsSkeleton() {
  return <SkeletonRegion label="Loading notifications" className={layout.groups}>
    {[0, 1].map((group) => <div key={group}>
      <div className={layout.dateHeading}><SkeletonBlock className="h-4 w-16 rounded" /></div>
      <div className="divide-y divide-border">{Array.from({ length: NOTIFICATION_PAGE_SIZE / 2 }, (_, index) => <NotificationItemSkeleton key={index} />)}</div>
    </div>)}
  </SkeletonRegion>;
}

export function NotificationInboxSkeleton() {
  return <section aria-hidden="true" data-skeleton-section="notification-inbox" className={layout.inbox}>
    <div className={layout.header}>
      <div>
        <SkeletonBlock className={layout.heading + " h-[1.25em] w-48 max-w-full rounded"} />
        <SkeletonBlock className={layout.unreadCount + " h-[1.4em] w-24 rounded"} />
      </div>
      <div className={layout.headerActions}>
        <SkeletonBlock className="h-11 w-28 rounded-lg" />
        <div className={layout.iconButton}><SkeletonBlock className="size-5 rounded" /></div>
      </div>
    </div>
    <div className={layout.filters}>
      {NOTIFICATION_FILTERS.map(({ id, label }) => <div key={id} className={layout.filter + " border-transparent"}>
        <div className="relative">
          <span className="invisible">{label}</span><SkeletonBlock className="absolute! inset-x-0 top-1 h-3 rounded" />
        </div>
      </div>)}
    </div>
    <NotificationRowsSkeleton />
    <LearnerPaginationSkeleton className={layout.pagination} />
  </section>;
}
