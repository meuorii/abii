import { SkeletonBlock } from "@/components/ui/skeleton";
import { notificationSettingGroups, settingsLayout as layout } from "./settings-layout";

export function SettingsBar({ className }: { className: string }) {
  return <SkeletonBlock className={"max-w-full rounded " + className} />;
}

export function SaveFooterSkeleton({ actionClass = "w-full @min-[500px]/settings-card:w-44", className = "" }: { actionClass?: string; className?: string }) {
  return <div className={layout.footer + " " + className}>
    <SettingsBar className="h-4 w-44" />
    <SettingsBar className={layout.control + " " + actionClass} />
  </div>;
}

export function SoundStudioSkeleton() {
  return <div aria-hidden="true">
    <div className="flex items-center justify-between gap-4">
      <div className="grid gap-2"><SettingsBar className="h-4 w-28" /><SettingsBar className="h-3 w-44" /></div>
      <div className={layout.switchTarget}><SettingsBar className="h-7 w-12 rounded-full!" /></div>
    </div>
    <div className="mt-5"><div className="flex justify-between gap-3"><SettingsBar className="h-4 w-16" /><SettingsBar className="h-4 w-9" /></div><SettingsBar className="mt-2 h-4 w-full rounded-full!" /></div>
    <div className={layout.trio + " mt-6 border-t border-border pt-6"}>{[0, 1, 2].map((index) => <div key={index} className={layout.field}>
      <SettingsBar className="h-5 w-36" /><SettingsBar className="h-4 w-52" />
      <div className={layout.soundControls}>
        <SettingsBar className={layout.control + " w-full"} /><SettingsBar className={layout.control + " " + layout.soundPreview} />
      </div>
    </div>)}</div>
    <SaveFooterSkeleton actionClass="w-36 self-start" />
  </div>;
}

export function NotificationSettingsSkeleton({ showStudyTime = false }: { showStudyTime?: boolean }) {
  return <div aria-hidden="true">
    <div className={layout.notificationGroups}>{notificationSettingGroups.map((group) => <div key={group.id}>
      <SettingsBar className={layout.groupHeading + " mb-4 h-[1.25em] w-48 xl:mb-5"} />
      <div className="divide-y divide-border">{group.types.map((type) => <div key={type} className={layout.notificationRow}>
        <div className="grid min-w-0 gap-2">
          <SettingsBar className={layout.label + " h-[1.2em] w-36"} />
          <SettingsBar className="h-3 w-64" />
          {type === "account_security" && <SettingsBar className="mt-1 h-3 w-24" />}
        </div>
        <div className={layout.switchTarget}><SettingsBar className="h-7 w-12 rounded-full!" /></div>
        {type === "daily_study_reminder" && showStudyTime && <div className={layout.notificationTime}>
          <SettingsBar className="h-4 w-40" /><SettingsBar className={layout.control + " w-full max-w-[220px]"} /><SettingsBar className="h-3 w-64" />
        </div>}
      </div>)}</div>
    </div>)}</div>
    <SaveFooterSkeleton actionClass="w-full @min-[500px]/settings-card:w-60" className="md:mt-7 xl:mt-8" />
  </div>;
}

export function SettingsManagementSkeleton() {
  return <div className="divide-y divide-border">{[0, 1].map((row) => <div key={row} className={layout.managementRow}>
    <div className="grid w-full min-w-0 flex-1 gap-2">
      <SettingsBar className={layout.label + " h-[1.25em] w-44"} /><SettingsBar className="h-4 w-96" />
    </div>
    <SettingsBar className={layout.control + " w-32 shrink-0"} />
  </div>)}</div>;
}
