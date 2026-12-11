"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SkeletonRegion } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast-provider";
import { isValidStudyTime, type NotificationPreferences, type NotificationType } from "@/lib/notifications/contracts";
import { notificationSettingGroups, settingsLayout as layout } from "@/components/settings/settings-layout";
import { NotificationSettingsSkeleton } from "@/components/settings/settings-placeholders";
import { SettingsSwitch } from "@/components/settings/settings-switch";
import { NOTIFICATION_PRESENTATION } from "./notification-display";
import { fetchNotificationPreferences, saveNotificationPreferences } from "./notification-client";
import { notificationSettingsPatch } from "./notification-settings-state";

export function NotificationPreferences({ studyTimezone }: { studyTimezone: string }) {
  const { toast } = useToast();
  const [saved, setSaved] = useState<NotificationPreferences | null>(null);
  const [draft, setDraft] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const savingRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try { const preferences = await fetchNotificationPreferences(); setSaved(preferences); setDraft(preferences); }
    catch (failure) { setLoadError(failure instanceof Error ? failure.message : "Notification preferences could not be loaded."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const patch = saved && draft ? notificationSettingsPatch(saved, draft) : {};
  const dirty = Object.keys(patch).length > 0;
  const missingDailyTime = Boolean(draft?.daily_study_reminder && !isValidStudyTime(draft.dailyStudyTime ?? ""));

  function toggle(type: NotificationType) {
    if (type === "account_security" || savingRef.current) return;
    setDraft((value) => value && { ...value, [type]: !value[type] });
  }

  async function save() {
    if (!dirty || savingRef.current || missingDailyTime) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const next = await saveNotificationPreferences(patch);
      setSaved(next);
      setDraft(next);
      toast({ kind: "success", title: "Notification preferences saved" });
    } catch (failure) {
      toast({ kind: "error", title: "Couldn’t save notification preferences", message: failure instanceof Error ? failure.message : "Your changes are still here. Try saving again." });
    } finally { savingRef.current = false; setSaving(false); }
  }

  return <div data-testid="notification-preferences" className="min-w-0">
    {loading ? <SkeletonRegion label="Loading notification preferences"><NotificationSettingsSkeleton showStudyTime={draft?.daily_study_reminder} /></SkeletonRegion> :
      !draft ? <div className="rounded-xl bg-error-bg p-4 text-sm text-error-text" role="alert">
        <p>{loadError}</p><Button variant="outline" className={"mt-3 " + layout.button} onClick={() => void load()}>Try again</Button>
      </div> : <>
        <div className={layout.notificationGroups}>{notificationSettingGroups.map((group) => (
          <section key={group.id} aria-labelledby={group.id + "-heading"} data-notification-group={group.id} className="min-w-0">
            <h3 id={group.id + "-heading"} className={layout.groupHeading + " mb-4 xl:mb-5"}>{group.title}</h3>
            <div className="divide-y divide-border">{group.types.map((type) => {
              const { label, description } = NOTIFICATION_PRESENTATION[type];
              const security = type === "account_security";
              return <div key={type} className={layout.notificationRow}>
                <div className="min-w-0">
                  <p id={type + "-label"} className={layout.label}>{label}</p>
                  <p id={type + "-description"} className={layout.description + " mt-1! md:mt-1.5!"}>{description}</p>
                  {security && <p id="security-mandatory" className={layout.help + " mt-2 flex items-center gap-1.5"}><LockKeyhole aria-hidden="true" className="size-3.5 shrink-0" />Always enabled</p>}
                </div>
                <SettingsSwitch checked={security || draft[type]} labelledBy={type + "-label"}
                  describedBy={type + "-description" + (security ? " security-mandatory" : "")} disabled={security || saving} onToggle={() => toggle(type)} />
                {type === "daily_study_reminder" && draft.daily_study_reminder && <div className={layout.notificationTime}>
                  <label htmlFor="dailyStudyTime" className={layout.label}>Preferred study time</label>
                  <input id="dailyStudyTime" type="time" required value={draft.dailyStudyTime ?? ""} aria-invalid={missingDailyTime}
                    aria-describedby={"daily-study-time-help" + (missingDailyTime ? " daily-study-time-error" : "")} disabled={saving}
                    onChange={(event) => { const value = event.target.value || null; setDraft((current) => current && { ...current, dailyStudyTime: value }); }}
                    className={layout.input + " max-w-[220px]"} />
                  <p id="daily-study-time-help" className={layout.help}>Uses your saved study timezone ({studyTimezone}). Delivery is approximate and depends on scheduler availability.</p>
                  {missingDailyTime && <p id="daily-study-time-error" className="text-sm text-error-text">Enter a preferred time before saving this reminder.</p>}
                </div>}
              </div>;
            })}</div>
          </section>
        ))}</div>
        <div className={layout.footer + " md:mt-7 xl:mt-8"}>
          <p className={layout.help}>Changes are saved to your account.</p>
          <Button disabled={!dirty || saving || missingDailyTime} className={layout.button} onClick={() => void save()}>{saving ? "Saving preferences…" : "Save Notification Preferences"}</Button>
        </div>
      </>}
  </div>;
}
