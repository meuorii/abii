"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast-provider";
import { SettingsSkeleton } from "@/components/ui/main-page-skeletons";
import { watchHeroArtwork } from "@/components/dashboard/dashboard-artwork";
import { StaggerItem } from "@/components/motion/scroll-reveal";
import { NotificationPreferences } from "@/components/notifications/notification-preferences";
import { ConfirmStudyRemoval, PrivacyInformation } from "./settings-data-modals";
import { SoundStudio } from "./sound-studio";
import { settingsLayout as layout } from "./settings-layout";
import { landingPages, sameStudyDraft, studyDraft, validSubjectTarget, type Preferences, type StudyDraft } from "./study-preferences-state";
import { TimezoneLibrary } from "./timezone-library";

type Operation = "preferences" | "export" | "history" | "materials";
type OperationResponse = { message?: string; error?: string; redirectTo?: string };

function SectionCard({ title, description, children, index, testId, id }: {
  title: string; description?: string; children: ReactNode; index: number; testId?: string; id?: string;
}) {
  return <StaggerItem index={index} revealOnFocus preserveShownOnReconfigure>
    <section id={id} data-testid={testId} data-settings-card className={layout.card}>
      <h2 className={layout.heading}>{title}</h2>
      {description && <p className={layout.description}>{description}</p>}
      <div className={layout.content}>{children}</div>
    </section>
  </StaggerItem>;
}

function ManagementRow({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <div className={layout.managementRow}>
    <div className="min-w-0">
      <h3 className={layout.label}>{title}</h3>
      <p className={layout.description + " mt-1.5! md:mt-2!"}>{description}</p>
    </div>
    {children}
  </div>;
}

async function request(url: string, method: string, payload?: unknown): Promise<OperationResponse> {
  const response = await fetch(url, { method, ...(payload === undefined ? {} : {
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  }) });
  const data: OperationResponse = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

export function SettingsClient({ initialUser }: { initialUser: { settings?: Partial<Preferences> | null } }) {
  const router = useRouter();
  const { toast } = useToast();
  const [refreshing, refresh] = useTransition();
  const saved = useMemo(() => studyDraft(initialUser.settings), [initialUser.settings]);
  const lastSaved = useRef(saved);
  const submitted = useRef<StudyDraft | null>(null);
  const [draft, setDraft] = useState(saved);
  const [targetEdited, setTargetEdited] = useState(false);
  const [saving, setSaving] = useState<Operation | null>(null);
  const operation = useRef<Operation | null>(null);
  const [confirmationError, setConfirmationError] = useState<string>();
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [confirmOperation, setConfirmOperation] = useState<"history" | "materials">("history");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [artwork, setArtwork] = useState<"pending" | "ready" | "failed">("pending");
  const hero = useRef<HTMLDivElement>(null);
  const ready = artwork !== "pending";

  useEffect(() => watchHeroArtwork(hero.current, setArtwork), []);
  useEffect(() => {
    const previous = lastSaved.current;
    if (sameStudyDraft(previous, saved)) return;
    const accepted = submitted.current;
    submitted.current = null;
    lastSaved.current = saved;
    setDraft((current) => sameStudyDraft(current, previous) || (accepted && sameStudyDraft(current, accepted)) ? saved : current);
  }, [saved]);

  const valid = validSubjectTarget(draft.targetSubjects);
  const dirty = !sameStudyDraft(draft, saved);
  const studyBusy = saving === "preferences" || refreshing;

  function edit(key: keyof StudyDraft, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function begin(key: Operation) {
    if (operation.current || refreshing) return false;
    operation.current = key;
    setSaving(key);
    if (key === "history" || key === "materials") setConfirmationError(undefined);
    return true;
  }

  function finish() {
    operation.current = null;
    setSaving(null);
  }

  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTargetEdited(true);
    if (!valid || !dirty || !begin("preferences")) return;
    try {
      const data = await request("/api/settings", "PATCH", {
        targetSubjects: Number(draft.targetSubjects), defaultLandingPage: draft.defaultLandingPage,
        subjectLayout: initialUser.settings?.subjectLayout ?? "grid", studyTimezone: draft.studyTimezone,
      });
      submitted.current = draft;
      toast({ kind: "success", title: data.message || "Study preferences saved" });
      refresh(() => router.refresh());
    } catch (error) {
      toast({ kind: "error", title: "Couldn’t save study preferences", message: error instanceof Error ? error.message : "Try saving again." });
    } finally { finish(); }
  }

  async function runAction(key: "export" | "history" | "materials") {
    if (key !== "export" && (!confirmOpen || confirmOperation !== key)) return;
    if (!begin(key)) return;
    try {
      if (key === "export") {
        const response = await fetch("/api/data/export");
        if (!response.ok) {
          const data: OperationResponse = await response.json().catch(() => ({}));
          throw new Error(data.error || "Your export could not be created.");
        }
        const objectUrl = URL.createObjectURL(await response.blob());
        const link = document.createElement("a");
        try {
          link.href = objectUrl;
          link.download = "abii-study-data-" + new Date().toISOString().slice(0, 10) + ".json";
          document.body.appendChild(link);
          link.click();
        } finally {
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        }
        toast({ kind: "success", title: "Study data export prepared", message: "Check your browser’s downloads." });
      } else {
        const data = await request(key === "history" ? "/api/data/history" : "/api/data/materials", "DELETE");
        toast({ kind: "success", title: data.message || (key === "history" ? "Study history cleared" : "Study materials deleted") });
        setConfirmOpen(false);
        const destination = data.redirectTo;
        if (destination) window.setTimeout(() => router.replace(destination), 900);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong. Please try again.";
      if (key === "history" || key === "materials") setConfirmationError(message);
      const title = key === "export" ? "Couldn’t prepare your export" :
        key === "history" ? "Couldn’t clear study history" : "Couldn’t delete study materials";
      toast({ kind: "error", title, message });
    } finally { finish(); }
  }

  function openConfirmation(key: "history" | "materials") {
    if (operation.current) return;
    setConfirmationError(undefined);
    setConfirmOperation(key);
    setConfirmOpen(true);
  }

  const targetError = targetEdited && !valid;
  const operationBusy = Boolean(saving) || refreshing;
  return <div className="relative min-w-0" aria-busy={!ready}>
    {!ready && <><span role="status" className="sr-only">Loading settings</span><SettingsSkeleton /></>}
    <div className={layout.workspace + (ready ? "" : " invisible absolute inset-x-0 top-0")} inert={!ready} aria-hidden={!ready || undefined}>
      <div ref={hero} className={artwork === "failed" ? "[&_.abii-page-hero__mascot]:hidden" : undefined}>
        <AbiiPageHero variant="settings" headingId="settings-hero-title" eyebrow={<p>Your preferences</p>}
          title={<h1 className="abii-hero-heading">Make Abii feel <span className="abii-hero-emphasis">like yours.</span></h1>}
          description={<p className="max-w-[390px]">Personalize your study experience and manage your data.</p>}
          mascotSrc="/dashboard-hero/settings.png" mascotAlt="Abii the pink otter" priority animateEntrance={ready} />
      </div>
      {ready && <>
        <SectionCard index={0} testId="study-preferences-panel" title="Study Preferences" description="Choose where you start and how Abii tracks your study days.">
          <form noValidate onSubmit={savePreferences}>
            <div className={layout.trio}>
              <div className={layout.field}>
                <label htmlFor="targetSubjects" className={layout.label}>Target number of subjects</label>
                <div className="relative">
                  <input id="targetSubjects" type="number" min={1} max={100} step={1} required value={draft.targetSubjects}
                    aria-invalid={targetError} aria-describedby={"subject-goal-help" + (targetError ? " subject-goal-error" : "")}
                    disabled={studyBusy} onChange={(event) => { setTargetEdited(true); edit("targetSubjects", event.target.value); }}
                    className={layout.input + " pr-[5.25rem]"} />
                  <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">subjects</span>
                </div>
                <div>
                  <p id="subject-goal-help" className={layout.help}>A personal study goal. You can create as many subjects as you need.</p>
                  {targetError && <p id="subject-goal-error" className="mt-2 text-sm text-error-text">Enter a whole number from 1 to 100.</p>}
                </div>
              </div>
              <div className={layout.field}>
                <label htmlFor="landingPage" className={layout.label}>Default landing page</label>
                <select id="landingPage" value={draft.defaultLandingPage} disabled={studyBusy} aria-describedby="landing-page-help"
                  onChange={(event) => edit("defaultLandingPage", event.target.value)} className={layout.input}>
                  {landingPages.map(([route, name]) => <option key={route} value={route}>{name}</option>)}
                </select>
                <p id="landing-page-help" className={layout.help}>Choose where you want to start after signing in.</p>
              </div>
              <div className={layout.field}><TimezoneLibrary value={draft.studyTimezone} disabled={studyBusy} onSelect={(value) => edit("studyTimezone", value)} /></div>
            </div>
            <div className={layout.footer}>
              <p className={layout.help}>Changes are saved to your account.</p>
              <Button type="submit" className={layout.button} disabled={!valid || !dirty || operationBusy}>{studyBusy ? "Saving Preferences…" : "Save Preferences"}</Button>
            </div>
          </form>
        </SectionCard>

        <SectionCard index={1} title="Sound & Feedback" description="Choose the sounds you hear during review.">
          <SoundStudio />
        </SectionCard>

        <SectionCard index={2} id="notification-preferences" testId="notification-preferences-panel" title="Notification Preferences">
          <NotificationPreferences studyTimezone={saved.studyTimezone} />
        </SectionCard>

        <SectionCard index={2} title="Data & Privacy" description="Download a copy of your study data and see how Abii handles each data control.">
          <div className="divide-y divide-border">
            <ManagementRow title="Export Study Data" description="Download your account, settings, notifications, learning materials, and study records as JSON.">
              <Button type="button" variant="outline" disabled={operationBusy} onClick={() => void runAction("export")} className={layout.button + " shrink-0"}>
                <Download aria-hidden="true" className="size-4 shrink-0" />{saving === "export" ? "Preparing…" : "Export"}
              </Button>
            </ManagementRow>
            <ManagementRow title="Privacy Information" description="Review what each data control removes or retains.">
              <Button type="button" variant="secondary" onClick={() => setPrivacyOpen(true)} className={layout.button + " shrink-0"}>Learn More</Button>
            </ManagementRow>
            <p className="flex flex-wrap gap-x-5 gap-y-2 pt-3 text-sm"><a className="font-semibold text-foreground underline decoration-primary underline-offset-4" href="/privacy">Privacy Policy</a><a className="font-semibold text-foreground underline decoration-primary underline-offset-4" href="/terms">Terms and Conditions</a><a className="font-semibold text-foreground underline decoration-primary underline-offset-4" href="/delete-account">How to delete your account</a></p>
          </div>
        </SectionCard>

        <SectionCard index={2} title="Danger Zone" description="These actions remove saved study information and cannot be undone.">
          <div className="divide-y divide-border">
            <ManagementRow title="Clear Study History" description="Removes review records, completed quizzes, and supporting activity. Your study materials and verified permanent badge awards remain.">
              <Button type="button" variant="outline" disabled={operationBusy} onClick={() => openConfirmation("history")} className={layout.button + " shrink-0 border-primary!"}>Clear History</Button>
            </ManagementRow>
            <ManagementRow title="Delete Study Materials" description="Removes subjects, folders, topics, flashcards, quiz sessions, and related records. Your account, preferences, and verified permanent badge awards remain.">
              <Button type="button" variant="outline" disabled={operationBusy} onClick={() => openConfirmation("materials")} className={layout.button + " shrink-0 border-primary!"}>Delete Materials</Button>
            </ManagementRow>
          </div>
        </SectionCard>
        <PrivacyInformation open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
        <ConfirmStudyRemoval operation={confirmOperation} open={confirmOpen} busy={saving === confirmOperation}
          error={confirmationError}
          onClose={() => { if (!operation.current) setConfirmOpen(false); }} onConfirm={() => void runAction(confirmOperation)} />
      </>}
    </div>
  </div>;
}
