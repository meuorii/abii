"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { BadgeImage } from "./badge-image";
import { RarityIndicator } from "./rarity-indicator";
import type { BadgePageItem } from "./types";
import type { BadgeShowcaseSurface } from "./featured-types";
import { Modal, modalCancelClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";

export function BadgeSelectionModal({ surface, earnedBadges, selectedIds, loadError, loading, onRetry, onClose, onSave }: {
  surface: BadgeShowcaseSurface;
  earnedBadges: BadgePageItem[];
  selectedIds: string[];
  loadError: string;
  loading: boolean;
  onRetry: () => void;
  onClose: () => void;
  onSave: (ids: string[]) => Promise<void>;
}) {
  const [draft, setDraft] = useState<string[]>(selectedIds);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const selected = new Set(draft);
  const showcaseName = surface === "dashboard" ? "Dashboard" : "Progress";

  const selectionSignature = selectedIds.join("\u001f");
  useEffect(() => { setDraft(selectionSignature ? selectionSignature.split("\u001f") : []); setSaveError(""); }, [selectionSignature]);

  function toggle(id: string) {
    setSaveError("");
    setDraft((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length >= 3 ? current : [...current, id]);
  }

  async function save() {
    setSaving(true);
    setSaveError("");
    try { await onSave(draft); }
    catch (error) { setSaveError(error instanceof Error ? error.message : "Your selection could not be saved. Please try again."); }
    finally { setSaving(false); }
  }

  return <Modal presentation="editorial" open action="update" size="lg" title="Choose Your Badges" description={`Select up to three unlocked badges to showcase on your ${showcaseName}.`} busy={saving} onClose={onClose} footer={<><button type="button" disabled={saving} onClick={onClose} className={modalCancelClass}>Cancel</button><button type="button" disabled={saving || loading} onClick={() => void save()} aria-busy={saving} className={modalPrimaryClass}><ModalButtonContent loading={saving} label="Save Changes" loadingLabel="Saving Your Badges…" /></button></>}>
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-foreground">{showcaseName} showcase</p><p aria-live="polite" className="shrink-0 text-xs font-bold tabular-nums text-primary">{draft.length} / 3 selected</p></div>
      <div role="group" aria-label={`${showcaseName} badge preview`} className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((slot) => {
          const badge = earnedBadges.find((item) => item.id === draft[slot]);
          return <div key={slot} className={`flex min-w-0 flex-col items-center justify-center rounded-xl border p-2 text-center ${badge ? "border-primary bg-secondary-surface" : "border-dashed border-border bg-background"}`}>
            {badge ? <><span className="flex size-10 items-center justify-center"><BadgeImage badgeId={badge.id} unlocked play="loop" alt={`${badge.name} badge`} className="size-full" /></span><span className="mt-1.5 line-clamp-2 text-[10px] font-semibold leading-3 text-foreground">{badge.name}</span></> : <><span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full border border-dashed border-border text-muted">{slot + 1}</span><span className="mt-1.5 text-[10px] leading-3 text-muted">Empty slot</span></>}
          </div>;
        })}
      </div>
      {loadError && <div role="alert" className="rounded-xl border border-border bg-background p-3"><p className="text-xs leading-5 text-error-text">{loadError}</p><button type="button" onClick={onRetry} disabled={loading} className="mt-2 inline-flex min-h-9 items-center rounded-lg px-2 text-xs font-bold text-primary underline underline-offset-2 disabled:opacity-60">{loading ? "Refreshing…" : "Retry loading badges"}</button></div>}
      {loading && <div role="status" className="rounded-xl bg-background px-4 py-5 text-center text-sm text-muted">Refreshing your earned badges…</div>}
      {!loading && earnedBadges.length === 0 ? <div className="rounded-xl bg-background px-4 py-8 text-center"><p className="text-sm font-semibold text-foreground">No unlocked badges yet</p><p className="mt-1 text-xs leading-5 text-muted">Check each badge’s requirement and keep studying to make progress. Unlocked badges will be available to feature here.</p></div> : <div className="grid max-h-[48dvh] grid-cols-1 gap-2 overflow-y-auto overscroll-contain pr-1 min-[440px]:grid-cols-2">
        {earnedBadges.map((badge) => {
          const isSelected = selected.has(badge.id);
          const disabled = !isSelected && draft.length >= 3;
          return <button key={badge.id} type="button" role="checkbox" aria-checked={isSelected} aria-label={`${isSelected ? "Remove" : "Select"} ${badge.name}`} disabled={disabled || loading || saving} onClick={() => toggle(badge.id)} className={`flex min-h-[82px] min-w-0 items-center gap-2.5 rounded-xl border p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${isSelected ? "border-primary bg-secondary-surface" : "border-border bg-surface enabled:hover:bg-surface-hover"}`}>
            <span className="flex aspect-square w-12 shrink-0 items-center justify-center"><BadgeImage badgeId={badge.id} unlocked play="loop" alt="" className="h-full w-full" /></span>
            <span className="min-w-0 flex-1"><span className="block break-words text-xs font-bold leading-4 text-foreground">{badge.name}</span><span className="mt-0.5 block"><RarityIndicator rarity={badge.rarity} /></span></span>
            <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-transparent"}`}><Check className="h-4 w-4" /></span>
          </button>;
        })}
      </div>}
      {draft.length >= 3 && <p className="text-[11px] leading-4 text-muted">You can feature up to three achievements. Remove one to choose a different badge.</p>}
      {saveError && <p role="alert" className="rounded-lg bg-error-bg px-3 py-2 text-xs leading-5 text-error-text">{saveError}</p>}
    </div>
  </Modal>;
}
