"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { Button } from "@/components/ui/button";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { rangeInputClassName } from "@/components/ui/range-input";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { BellRing, Clock3, Download, Grid2X2, Layers3, List, Play, ShieldCheck, SlidersHorizontal, Volume2 } from "lucide-react";
import { NotificationPreferences } from "@/components/notifications/notification-preferences";
import { getAbiiSoundVolume, isAbiiSoundEnabled, playAbiiSound, setAbiiSoundEnabled, setAbiiSoundVolume } from "@/lib/sounds";

type Preferences = { targetSubjects: number; defaultLandingPage: string; subjectLayout: "grid" | "list"; studyTimezone: string };
type InitialUser = { settings?: Partial<Preferences> | null };
type Notice = { kind: "success" | "error"; text: string } | null;
type NoticeKey = "preferences" | "export" | "history" | "materials";
type NoticeMap = Partial<Record<NoticeKey, Notice>>;
const defaultPreferences: Preferences = { targetSubjects: 5, defaultLandingPage: "/dashboard", subjectLayout: "grid", studyTimezone: "UTC" };

const inputClass = "mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-secondary-surface";
const rowClass = "flex min-w-0 flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between";

function SectionCard({ icon, title, description, children, delay = 0, className = "", testId, id }: { icon: ReactNode; title: string; description: string; children: ReactNode; delay?: number; className?: string; testId?: string; id?: string }) {
  return <ScrollReveal delay={delay} className={`min-w-0 ${className}`}><section id={id} data-testid={testId} className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5">
    <div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary-surface text-primary" aria-hidden="true">{icon}</span><div className="min-w-0"><h2 className="text-base font-semibold tracking-[-0.02em] text-foreground">{title}</h2><p className="mt-1 text-xs leading-5 text-muted sm:text-[13px]">{description}</p></div></div>
    <div className="mt-4 min-w-0 flex-1">{children}</div>
  </section></ScrollReveal>;
}

function InlineNotice({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return <p role={notice.kind === "error" ? "alert" : "status"} className={`rounded-xl px-3.5 py-2.5 text-sm ${notice.kind === "error" ? "bg-error-bg text-error-text" : "bg-success-bg text-success-text"}`}>{notice.text}</p>;
}

export function SettingsClient({ initialUser }: { initialUser: InitialUser }) {
  const router = useRouter();
  const [preferences, setPreferences] = useState<Preferences>(() => ({ ...defaultPreferences, ...(initialUser.settings ?? {}), defaultLandingPage: initialUser.settings?.defaultLandingPage === "/favorites" ? "/dashboard" : initialUser.settings?.defaultLandingPage ?? defaultPreferences.defaultLandingPage }));
  const [saving, setSaving] = useState("");
  const [notices, setNotices] = useState<NoticeMap>({});
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"history" | "materials" | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundVolume, setSoundVolumeState] = useState(42);

  useEffect(() => {
    setSoundEnabled(isAbiiSoundEnabled());
    setSoundVolumeState(getAbiiSoundVolume());
  }, []);

  function setNoticeFor(key: NoticeKey, value: Notice) {
    setNotices((previous) => ({ ...previous, [key]: value }));
  }

  function updateSoundEnabled(enabled: boolean) {
    setSoundEnabled(enabled);
    setAbiiSoundEnabled(enabled);
  }

  function updateSoundVolume(volume: number) {
    setSoundVolumeState(volume);
    setAbiiSoundVolume(volume);
  }

  async function request(url: string, method: string, body?: unknown) {
    const response = await fetch(url, { method, ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
    return data;
  }

  async function savePreferences(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving("preferences");
    setNoticeFor("preferences", null);
    try {
      const data = await request("/api/settings", "PATCH", preferences);
      setNoticeFor("preferences", { kind: "success", text: data.message || "Preferences saved. Your study experience is updated." });
      router.refresh();
    } catch (error) {
      setNoticeFor("preferences", { kind: "error", text: error instanceof Error ? error.message : "Couldn’t save preferences. Check your connection and try again." });
    } finally { setSaving(""); }
  }

  async function runAction(key: "export" | "history" | "materials") {
    setSaving(key);
    setNoticeFor(key, null);
    try {
      if (key === "export") {
        const response = await fetch("/api/data/export");
        if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error || "Your export could not be created."); }
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = `abii-study-data-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        setNoticeFor("export", { kind: "success", text: "Your study data export has been prepared. Check your browser’s downloads." });
      } else {
        const endpoint = key === "history" ? "/api/data/history" : "/api/data/materials";
        const data = await request(endpoint, "DELETE");
        setNoticeFor(key, { kind: "success", text: data.message || (key === "history" ? "Study history cleared. Your subjects and flashcards are still here." : "Study materials deleted. Your account is still active.") });
        setConfirmAction(null);
        if (data.redirectTo) window.setTimeout(() => router.replace(data.redirectTo), 900);
      }
    } catch (error) {
      setNoticeFor(key, { kind: "error", text: error instanceof Error ? error.message : "Something went wrong." });
    } finally { setSaving(""); }
  }

  const layoutChoices = [
    { value: "grid", label: "Grid View", Icon: Grid2X2 },
    { value: "list", label: "List View", Icon: List },
  ] as const;

  return <div className="mx-auto w-full min-w-0 space-y-4 p-4 sm:space-y-5 sm:p-6 xl:px-6 xl:py-7">
    <AbiiPageHero variant="settings" headingId="settings-hero-title" eyebrow={<p>Your preferences</p>} title={<h1 className="abii-hero-heading">Make Abii feel <span className="abii-hero-emphasis">like yours.</span></h1>} description={<p className="max-w-[390px]">Personalize your study experience and manage your data.</p>} mascotSrc="/dashboard-hero/settings.png" mascotAlt="Abii holding a settings gear" priority />

    <div className="space-y-2" aria-live="polite">{(Object.entries(notices) as [NoticeKey, Notice][]).filter((entry) => entry[1]).map(([key, item]) => <InlineNotice key={key} notice={item} />)}</div>

    <div data-testid="settings-panels" className="grid min-w-0 items-stretch gap-3 sm:gap-4 lg:grid-cols-12">
      <SectionCard className="lg:col-span-6" testId="study-preferences-panel" icon={<SlidersHorizontal className="h-5 w-5" />} title="Study Preferences" description="Choose how Abii organizes your study experience.">
        <form onSubmit={savePreferences} className="flex h-full min-w-0 flex-col gap-4">
          <div className="grid min-w-0 gap-4">
            <div className="grid min-w-0 gap-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(96px,140px)] sm:items-center"><div><label htmlFor="targetSubjects" className="text-sm font-semibold text-foreground">Target number of subjects</label><p className="mt-1 text-xs leading-5 text-muted">A personal study goal, not a limit on creating subjects.</p></div><input id="targetSubjects" type="number" min={1} max={100} required value={preferences.targetSubjects} onChange={(event) => setPreferences({ ...preferences, targetSubjects: Number(event.target.value) })} className={inputClass + " mt-0"} /></div>
            <div><label htmlFor="landingPage" className="text-sm font-semibold text-foreground">Default landing page</label><p className="mt-1 text-xs leading-5 text-muted">Choose where you want to start after signing in.</p><select id="landingPage" value={preferences.defaultLandingPage} onChange={(event) => setPreferences({ ...preferences, defaultLandingPage: event.target.value })} className={inputClass}><option value="/dashboard">Dashboard</option><option value="/subjects">My Subjects</option><option value="/review">Review</option><option value="/progress">Progress</option></select></div>
            <fieldset className="min-w-0"><legend className="text-sm font-semibold text-foreground">Preferred subject layout</legend><p className="mt-1 text-xs leading-5 text-muted">Choose how subjects appear in My Subjects.</p><div className="mt-3 grid grid-cols-2 gap-3">{layoutChoices.map(({ value, label, Icon }) => <button key={value} type="button" aria-pressed={preferences.subjectLayout === value} onClick={() => setPreferences({ ...preferences, subjectLayout: value })} className={`flex min-h-[64px] min-w-0 items-center justify-center gap-2 rounded-xl border px-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2 ${preferences.subjectLayout === value ? "border-primary bg-secondary-surface text-primary" : "border-border bg-surface text-muted hover:bg-background"}`}><Icon aria-hidden="true" className="h-4 w-4 shrink-0" /><span className="break-words">{label}</span>{preferences.subjectLayout === value && <span className="sr-only">Selected</span>}</button>)}</div></fieldset>
            <div><label htmlFor="studyTimezone" className="text-sm font-semibold text-foreground">Study timezone</label><p className="mt-1 text-xs leading-5 text-muted">Used for study days, streaks, and reminders. Enter a valid IANA timezone such as Asia/Manila.</p><input id="studyTimezone" type="text" autoComplete="off" spellCheck={false} required value={preferences.studyTimezone} onChange={(event) => setPreferences({ ...preferences, studyTimezone: event.target.value })} className={inputClass} /></div>
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p className="text-xs text-muted">Saved to your account.</p><Button type="submit" disabled={Boolean(saving)}>{saving === "preferences" ? "Saving Preferences…" : "Save Preferences"}</Button></div>
        </form>
      </SectionCard>

      <div data-testid="settings-right-stack" className="grid min-w-0 gap-3 sm:gap-4 lg:col-span-6 lg:grid-rows-2">
        <SectionCard icon={<Volume2 className="h-5 w-5" />} title="Quiz Sound Effects" description="Adjust the feedback you hear during reviews.">
          <div className="flex h-full min-w-0 flex-col">
            <div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-foreground">Sound effects</p><p className="mt-1 text-xs text-muted" aria-live="polite">Sound {soundEnabled ? "On" : "Off"}</p></div><button type="button" role="switch" aria-checked={soundEnabled} aria-label={`Quiz Sound Effects: Sound ${soundEnabled ? "On" : "Off"}`} onClick={() => updateSoundEnabled(!soundEnabled)} className={`relative h-7 w-12 shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-2 ${soundEnabled ? "bg-primary" : "bg-border"}`}><span aria-hidden="true" className={`absolute top-1 h-5 w-5 rounded-full bg-surface shadow-sm transition-all ${soundEnabled ? "left-6" : "left-1"}`} /></button></div>
            <label htmlFor="quizSoundVolume" className="mt-3 flex items-center justify-between gap-3 text-xs font-medium text-muted"><span>Volume</span><span>{soundVolume}%</span></label><input id="quizSoundVolume" aria-valuetext={`${soundVolume}%`} type="range" min={0} max={100} value={soundVolume} onChange={(event) => updateSoundVolume(Number(event.target.value))} className={`${rangeInputClassName} mt-1.5 w-full`} style={{ "--volume-progress": `${soundVolume}%` } as React.CSSProperties} />
            <div className="mt-auto grid grid-cols-1 gap-2 pt-4 sm:grid-cols-3">{([ ["correct", "Preview Correct"], ["wrong", "Preview Incorrect"], ["complete", "Preview Complete"] ] as const).map(([kind, label]) => <Button key={kind} type="button" variant="outline" size="sm" className="min-w-0 whitespace-normal px-2" onClick={() => playAbiiSound(kind)}><Play aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />{label}</Button>)}</div>
          </div>
        </SectionCard>

        <SectionCard icon={<ShieldCheck className="h-5 w-5" />} title="Data & Privacy" description="Export your supported account data or manage saved study materials.">
          <div className="divide-y divide-border rounded-xl border border-border px-3.5 sm:px-4">
            <div className={rowClass}><div className="flex min-w-0 gap-3"><span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary-surface text-primary"><Download className="h-5 w-5" /></span><div className="min-w-0"><p className="text-sm font-semibold text-foreground">Export Study Data</p><p className="mt-1 text-xs leading-5 text-muted">Download your account, settings, notifications, learning materials, and study records as JSON.</p></div></div><Button type="button" variant="outline" disabled={Boolean(saving)} onClick={() => void runAction("export")} className="shrink-0">{saving === "export" ? "Preparing…" : "Export"}</Button></div>
            <div className={rowClass}><div className="min-w-0"><p className="text-sm font-semibold text-foreground">Privacy Information</p><p className="mt-1 text-xs leading-5 text-muted">Review what each available data control changes.</p></div><Button type="button" variant="secondary" onClick={() => setPrivacyOpen(true)} className="shrink-0">Learn More</Button></div>
          </div>
          {notices.export && <div className="mt-3"><InlineNotice notice={notices.export} /></div>}
        </SectionCard>
      </div>
    </div>

    <SectionCard id="notification-preferences" testId="notification-preferences-panel" icon={<BellRing className="h-5 w-5" />} title="Notification Preferences" description="Choose which learning updates and reminders you’d like to receive." delay={0.06}>
      <NotificationPreferences />
    </SectionCard>

    <SectionCard icon={<Layers3 className="h-5 w-5" />} title="Danger Zone" description="These actions remove saved study information and cannot be undone." delay={0.12}>
      <div className="grid min-w-0 items-stretch gap-3 sm:grid-cols-2 sm:gap-4">
        <section className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border bg-background p-4"><div className="flex min-w-0 items-start gap-3"><Clock3 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><div className="min-w-0"><h3 className="text-sm font-semibold text-foreground">Clear Study History</h3><p className="mt-1 text-xs leading-5 text-muted">Removes review records, completed quiz sessions, and activity evidence. Your subjects and flashcards remain; verified permanent badge awards are kept.</p></div></div><Button type="button" variant="outline" disabled={Boolean(saving)} onClick={() => setConfirmAction("history")} className="self-start border-primary">Clear History</Button></section>
        <section className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border bg-background p-4"><div className="flex min-w-0 items-start gap-3"><Layers3 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><div className="min-w-0"><h3 className="text-sm font-semibold text-foreground">Delete Study Materials</h3><p className="mt-1 text-xs leading-5 text-muted">Removes subjects, folders, topics, flashcards, all quiz sessions, and related records. Your account, preferences, and verified permanent badge awards remain.</p></div></div><Button type="button" variant="outline" disabled={Boolean(saving)} onClick={() => setConfirmAction("materials")} className="self-start border-primary">Delete Materials</Button></section>
      </div>
      {notices.history && <div className="mt-3"><InlineNotice notice={notices.history} /></div>}
      {notices.materials && <div className="mt-3"><InlineNotice notice={notices.materials} /></div>}
    </SectionCard>

    <Modal presentation="editorial" open={privacyOpen} onClose={() => setPrivacyOpen(false)} action="information" size="lg" title="Your data, your choice" description="What these controls do" footer={<Button type="button" onClick={() => setPrivacyOpen(false)}>Close</Button>}>
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-border bg-background p-4"><h3 className="text-sm font-semibold text-foreground">Export Data</h3><p className="mt-1 text-xs leading-5 text-muted">Downloads account details and settings, folders, subjects, topics, flashcards, review history, completed study sessions, and notifications as JSON. Password hashes and session tokens are not included.</p></section>
        <section className="min-w-0 rounded-xl border border-border bg-background p-4"><h3 className="text-sm font-semibold text-foreground">Clear History</h3><p className="mt-1 text-xs leading-5 text-muted">Removes review records, completed quiz sessions, achievement activity, and supporting badge evidence. Study materials and verified permanent badge awards remain.</p></section>
        <section className="min-w-0 rounded-xl border border-border bg-background p-4"><h3 className="text-sm font-semibold text-foreground">Delete Materials</h3><p className="mt-1 text-xs leading-5 text-muted">Removes subjects, subject folders, topics, topic folders, flashcards, quiz sessions, review records, and supporting achievement activity. Your account, preferences, and verified permanent badge awards remain.</p></section>
        <section className="min-w-0 rounded-xl border border-border bg-background p-4"><h3 className="text-sm font-semibold text-foreground">Delete Account</h3><p className="mt-1 text-xs leading-5 text-muted">Available from Profile. After you type DELETE and confirm, your account, settings, materials, records, badge awards, notifications, and sessions are removed.</p></section>
      </div>
      <p className="rounded-xl bg-background p-3 text-xs leading-5 text-muted">This summary describes the data controls currently implemented in Abii. It does not make additional privacy guarantees.</p>
    </Modal>

    <Modal presentation="editorial" open={confirmAction !== null} onClose={() => { if (!saving) setConfirmAction(null); }} action="delete" alert busy={Boolean(saving)} title={confirmAction === "history" ? "Clear Study History?" : "Delete Study Materials?"} description={confirmAction === "history" ? "Remove review history and completed quiz records." : "Remove your saved study materials and related records."} footer={<><button type="button" disabled={Boolean(saving)} onClick={() => setConfirmAction(null)} className={modalCancelClass}>Cancel</button><button type="button" disabled={Boolean(saving)} onClick={() => { if (confirmAction) void runAction(confirmAction); }} className={modalDangerClass}><ModalButtonContent loading={Boolean(saving)} label={confirmAction === "history" ? "Clear History" : "Delete Materials"} loadingLabel={saving === "history" ? "Clearing History…" : "Deleting Materials…"} /></button></>}>
      {confirmAction === "history" ? <p className="text-sm leading-6 text-muted">Review records, completed quiz sessions, and supporting achievement activity will be removed. Your subjects, flashcards, account preferences, and verified permanent badge awards will remain.</p> : <p className="text-sm leading-6 text-muted">Subjects, folders, topics, flashcards, quiz sessions, review records, and supporting achievement activity will be removed. Your account, preferences, and verified permanent badge awards will remain.</p>}
    </Modal>
  </div>;
}
