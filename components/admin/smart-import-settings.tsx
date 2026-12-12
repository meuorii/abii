"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { SettingsSwitch } from "@/components/settings/settings-switch";
import { Button } from "@/components/ui/button";
import { Modal, modalCancelClass, modalPrimaryClass } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import { budgetState, importLabels, limitKeys, minimum, validLimit, type ImportSettings, type ImportSnapshot } from "@/lib/smart-import/limits";
import { AdminPageHero } from "./admin-page-hero";
import { AdminPanel } from "./admin-ui";
import { ImportSettingsSkeleton, settingsActions, settingsSplit } from "./import-settings-skeleton";

const endpoint = "/api/admin/settings?section=smartImport";
const statuses = {
  unavailable: "Usage is unavailable. Refresh to check the remaining budget.",
  stale: "Usage is out of date. Refresh for current totals.",
  limited: "The provider has temporarily limited new requests.",
  exhausted: "The shared budget cannot cover another request. Existing drafts can still be saved.",
  low: "The shared budget is running low. New imports may be limited.",
  healthy: "The shared daily budget has capacity.",
};

function Usage({ snapshot, refresh, pending }: {
  snapshot: ImportSnapshot; refresh: () => void; pending: string;
}) {
  const { metrics, values } = snapshot;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const state = budgetState(metrics, values, now);
  const rows = metrics ? [
    ["Imports attempted", metrics.attempts],
    ["Completed imports", metrics.completed],
    ["Generated flashcards", metrics.generated],
    ["Failed imports", metrics.failed],
    ["Reported tokens", metrics.tokens],
    ["Unreconciled tokens", Math.max(0, metrics.reserved - metrics.tokens)],
    ["Requests charged", metrics.requests],
    ["Tokens remaining", Math.max(0, values.tokens - metrics.reserved)],
    ["Requests remaining", Math.max(0, values.requests - metrics.requests)],
  ] as const : [];
  return <AdminPanel stretch revealOnFocus title="Usage overview" description="Today in UTC · Abii’s shared budget"
    actions={<Button variant="outline" onClick={refresh} disabled={!!pending}>{pending === "refresh" ? "Refreshing…" : "Refresh"}</Button>}>
    {metrics && <>
      <dl className="divide-y divide-border text-sm">
        {rows.map(([label, value]) => <div key={label} className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
          <dt className="text-muted">{label}</dt>
          <dd className="text-lg font-semibold tabular-nums">{value.toLocaleString()}</dd>
        </div>)}
      </dl>
      <p className="my-3 text-sm text-muted">Last updated <time dateTime={metrics.updatedAt}>{new Date(metrics.updatedAt).toLocaleString(undefined, { timeZone: "UTC" })} UTC</time></p>
    </>}
    <p role="status" className={state === "healthy" ? "rounded-xl bg-success-bg p-3 text-sm text-success-text" : "rounded-xl bg-warning-bg p-3 text-sm text-warning-text"}>
      {statuses[state]} {state === "limited" && metrics?.blockedUntil && <>Try again after {new Date(metrics.blockedUntil).toLocaleString()}.</>}
    </p>
  </AdminPanel>;
}

async function requestSettings(payload?: object) {
  const response = await fetch(endpoint, {
    cache: "no-store", signal: AbortSignal.timeout(20_000),
    ...(payload ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : {}),
  });
  const data = await response.json();
  if (!response.ok) {
    const message = response.status === 401 || response.status === 403
      ? "Sign in again with administrator access to continue."
      : data.message || "Smart Import settings are unavailable. Try again.";
    throw Object.assign(new Error(message), { status: response.status });
  }
  const snapshot = payload ? data.snapshot : data;
  if (!snapshot?.values || !snapshot.ceilings || !snapshot.config) throw new Error();
  return snapshot as ImportSnapshot;
}

export function SmartImportSettings() {
  const { toast } = useToast();
  const [snapshot, setSnapshot] = useState<ImportSnapshot | null>(null);
  const [draft, setDraft] = useState<ImportSettings | null>(null);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const locked = useRef(false);

  const dirty = !!draft && !!snapshot && (draft.enabled !== snapshot.values.enabled ||
    limitKeys.some(key => draft[key] !== snapshot.values[key]));

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    let current = true;
    requestSettings().then(value => { if (current) setSnapshot(value); })
      .catch(() => { if (current) setError("Unable to load Smart Import settings. Check your administrator session and try again."); });
    return () => { current = false; };
  }, []);

  async function submit(operation: "save" | "refresh" | "reload") {
    if (locked.current) return;
    locked.current = true;
    const saving = operation === "save";
    setPending(operation);
    setError("");
    try {
      const next = await requestSettings(saving ? {
        action: "settings", section: "smartImport", revision: snapshot?.revision,
        values: { ...draft, confirmed: confirm },
      } : undefined);
      if (operation === "refresh" && dirty && snapshot?.revision !== next.revision) {
        setConflict(true);
        setError("Settings changed elsewhere. Reload the latest settings before editing again.");
        return;
      }
      setSnapshot(next);
      if (operation !== "refresh" || !dirty) setDraft(null);
      setConflict(false);
      if (saving) toast({ kind: "success", title: "Smart Import settings saved" });
    } catch (reason) {
      const failure = reason instanceof Error && "status" in reason;
      if (failure && reason.status === 409) setConflict(true);
      const message = failure ? reason.message : saving
        ? "The save could not be confirmed. Retry to check your changes."
        : "Unable to refresh settings. Try again.";
      setError(message);
      toast({ kind: "error", title: saving ? "Settings not confirmed" : "Settings unavailable", message });
    } finally {
      setConfirm(false);
      setPending("");
      locked.current = false;
    }
  }

  if (!snapshot && !error) return <ImportSettingsSkeleton />;
  const values = draft ?? snapshot?.values;
  const failure = error && <div role="alert" className="grid gap-3 rounded-xl bg-error-bg p-4 text-sm text-error-text">
    <p>{error}</p>
    {(conflict || !snapshot) && <Button variant="outline" disabled={!!pending} className="justify-self-start" onClick={() => void submit("reload")}>
      {conflict ? "Discard changes and reload" : "Retry loading"}
    </Button>}
  </div>;
  return <>
    <a href="/admin/settings" className="inline-flex min-h-11 items-center gap-1 justify-self-start rounded-lg px-1 text-sm font-semibold text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary-hover">
      <ChevronLeft size={18} aria-hidden="true" />Settings
    </a>
    <AdminPageHero page="settings" smartImport />
    {snapshot && values ? <form aria-label="Smart Import settings" className="@container/import grid min-w-0 gap-5 wrap-anywhere" onSubmit={event => {
      event.preventDefault();
      if (pending || conflict || !dirty) return;
      if (snapshot.values.enabled && !values.enabled) setConfirm(true);
      else void submit("save");
    }}>
      <AdminPanel title="Availability" revealOnFocus>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p id="import-enabled" className="text-sm font-semibold">Allow learners to import documents and generate flashcards</p>
            <p id="import-saved" className="mt-1 text-sm text-muted">Saved setting is {snapshot.values.enabled ? "on" : "off"}. Learners can still study and save valid completed drafts when paused.</p>
          </div>
          <SettingsSwitch checked={values.enabled} labelledBy="import-enabled" describedBy="import-saved"
            disabled={!!pending || (!snapshot.config.ready && !snapshot.values.enabled)}
            onToggle={() => setDraft({ ...values, enabled: !values.enabled })} />
        </div>
        <dl className="mt-5 grid gap-1 border-t border-border pt-4">
          <dt className="text-sm text-muted">Provider and model · Set on the server</dt>
          <dd className="font-semibold">{snapshot.config.provider} · {snapshot.config.model}</dd>
        </dl>
        {!snapshot.config.ready && <p role="status" className="mt-3 rounded-xl bg-warning-bg p-3 text-sm text-warning-text">Generation is unavailable until the operator configures and verifies the provider.</p>}
      </AdminPanel>
      <div className={settingsSplit}>
        <AdminPanel stretch revealOnFocus title="Usage limits" description="Limits apply to new imports after saving.">
          <fieldset disabled={!!pending} className="grid min-w-0 gap-3">
            <legend className="sr-only">Import limits</legend>
            {limitKeys.map(key => {
              const invalid = !validLimit(key, values[key], snapshot.ceilings);
              const fixed = minimum(key) === snapshot.ceilings[key];
              return <label key={key} className="grid min-w-0 grid-cols-[minmax(0,1fr)_6rem] items-center gap-x-3 gap-y-1 text-sm font-medium">
                <span>{importLabels[key]}{fixed && <span className="block text-xs text-muted">Fixed on server</span>}</span>
                <input type="number" inputMode="numeric" required readOnly={fixed} min={minimum(key)} max={snapshot.ceilings[key]} step={1}
                  aria-invalid={invalid} aria-describedby={invalid ? `${key}-error` : undefined}
                  className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-2 text-center tabular-nums read-only:text-muted focus-visible:outline-2 focus-visible:outline-primary-hover aria-invalid:border-error"
                  value={Number.isNaN(values[key]) ? "" : values[key]} onChange={event => setDraft({ ...values, [key]: event.target.valueAsNumber })} />
                {invalid && <span id={`${key}-error`} className="col-span-full text-error-text">Enter a whole number from {minimum(key)} to {snapshot.ceilings[key]}.</span>}
              </label>;
            })}
          </fieldset>
          <p className="mt-4 text-sm leading-6 text-muted">Learner limits reset on each learner’s study day. Shared budgets reset at midnight UTC. Provider limits also apply.</p>
        </AdminPanel>
        <Usage snapshot={snapshot} refresh={() => void submit("refresh")} pending={pending} />
      </div>
      {failure}
      <ScrollReveal preset="inner" revealOnFocus>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p role="status" className="text-sm font-medium text-muted">{pending === "save" ? "Saving changes…" : dirty ? "Unsaved changes" : "No unsaved changes"}</p>
          <div className={settingsActions}>
            <Button type="submit" className="sm:min-w-48" disabled={!!pending || conflict || !dirty || (values.enabled && !snapshot.config.ready) || limitKeys.some(key => !validLimit(key, values[key], snapshot.ceilings))}>
              {pending === "save" ? "Saving…" : "Save Settings"}
            </Button>
            <Button variant="outline" disabled={!!pending || !dirty} onClick={() => {
              if (conflict) void submit("reload");
              else { setDraft(null); setError(""); }
            }}>Discard changes</Button>
          </div>
        </div>
      </ScrollReveal>
      <Modal open={confirm} alert title="Disable Smart Import?" action="confirmation" busy={!!pending} onClose={() => setConfirm(false)}
        footer={<><button type="button" className={modalCancelClass} disabled={!!pending} onClick={() => setConfirm(false)}>Cancel</button>
          <button type="button" className={modalPrimaryClass} disabled={!!pending} onClick={() => void submit("save")}>{pending ? "Saving…" : "Disable import"}</button></>}>
        <p className="text-sm leading-6">This blocks new imports. Existing flashcards stay available and learners can save completed drafts until they expire.</p>
      </Modal>
    </form> : failure}
  </>;
}
