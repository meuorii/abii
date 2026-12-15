"use client";

import { useEffect, useMemo, useState } from "react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { Button } from "@/components/ui/button";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import { structuredPrompt } from "@/lib/smart-import/structured-prompt";
import { PASTE_BYTE_LIMIT, parsePaste, type PasteFormat } from "@/lib/smart-import/paste-parser";
import { actions, checkClass, errorClass, heading, pasteCanvas, utility } from "./layout";

const control = "min-h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-primary-active";
export type PasteDraft = { mode?: "structured" | "enhanced" | "classic"; enhanced?: boolean; literalTabs?: true; text: string; auto: boolean; field: string; record: string; customField: string; customRecord: string; excludeInvalid: boolean; expanded: boolean };
export const initialPaste: PasteDraft = { mode: "structured", text: "", auto: true, field: "\t", record: "\n", customField: "", customRecord: "", excludeInvalid: false, expanded: false };

export function PasteEditor({ draft, change, review, cancel, error, signIn }: {
  draft: PasteDraft;
  change: (draft: PasteDraft) => void;
  review: (text: string, format: PasteFormat, excludeInvalid: boolean) => void;
  cancel: () => void;
  error: string; signIn: boolean;
}) {
  const [preview, setPreview] = useState(draft.text);
  const [confirm, setConfirm] = useState(false);
  const [configure, setConfigure] = useState(false);
  const [hints, setHints] = useState(true);
  const [explanations, setExplanations] = useState(true);
  const mode = draft.mode ?? (draft.enhanced ? "enhanced" : "classic");
  const [exam, setExam] = useState(false);
  const [comprehensive, setComprehensive] = useState(false);
  const aiPrompt = structuredPrompt({ hints, explanations, exam, comprehensive });
  const [showPrompt, setShowPrompt] = useState(false);
  const { toast } = useToast();
  useEffect(() => {
    const handle = setTimeout(() => setPreview(draft.text), 180);
    return () => clearTimeout(handle);
  }, [draft.text]);

  const field = draft.field === "custom" ? draft.customField : draft.field;
  const record = draft.record === "custom" ? draft.customRecord : draft.record;
  const format = useMemo<PasteFormat>(() => mode !== "classic" ? mode : draft.auto ? "auto" : { field, record, ...(draft.literalTabs && field === "\t" && record === "\n" && { literalTabs: true }) }, [mode, draft.auto, field, record, draft.literalTabs]);
  const parsed = useMemo(() => parsePaste(preview, format), [preview, format]);
  const current = preview === draft.text;
  const detected = parsed.detected;
  const separatorName = (value: string) => ({ "\t": "Tab", "\n": "New line", ",": "Comma", "|": "Vertical bar", ";": "Semicolon" }[value] ?? "Custom");
  const count = parsed.cards.length;
  const repairs = parsed.cards.filter(card => card.supportIssue);
  const blocked = !current || !count || Boolean(parsed.error) || Boolean(parsed.issues.length && !draft.excludeInvalid);

  function update(patch: Partial<PasteDraft>) {
    change({ ...draft, excludeInvalid: false, literalTabs: undefined, ...patch });
  }

  async function copyPrompt() {
    if (mode !== "structured") update({ mode: "structured" });
    try {
      await navigator.clipboard.writeText(aiPrompt);
      setConfigure(false);
      toast({ kind: "success", title: "Prompt copied" });
    } catch {
      toast({ kind: "error", title: "Clipboard unavailable", message: "Select and copy the prompt manually." });
      setShowPrompt(true);
    }
  }

  return <ScrollReveal className={utility} preset="card" rootMargin="0px" amount={0.01} revealOnFocus>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h2 className={heading}>Paste your flashcards</h2>
      <Button variant="outline" onClick={() => { setShowPrompt(false); setConfigure(true); }}>Copy AI Prompt</Button>
    </header>
    <label htmlFor="paste-flashcards" className="block text-sm text-muted">Paste prepared questions and answers from your notes or AI assistant.</label>
    <textarea id="paste-flashcards" value={draft.text} onChange={event => update({ text: event.currentTarget.value })}
      className={pasteCanvas} wrap="soft" placeholder="Paste your flashcards here…" spellCheck={false}
      aria-invalid={current && Boolean(draft.text && (parsed.error || parsed.issues.length))}
      aria-describedby={`paste-detected${current && draft.text && parsed.error ? " paste-error" : ""}${current && parsed.issues.length ? " paste-issues" : ""}`} />
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p id="paste-detected" role="status" className="text-sm text-muted">{current ? `${count - repairs.length} valid · ${parsed.issues.length} invalid${repairs.length ? ` · ${repairs.length} need support edits` : ""}` : "Checking format…"}</p>
      <Button variant="ghost" disabled={!draft.text} onClick={() => draft.text.trim() ? setConfirm(true) : update({ text: "" })}>Clear</Button>
    </div>
    <details open={draft.expanded} onToggle={event => {
      if (event.currentTarget.open !== draft.expanded) change({ ...draft, expanded: event.currentTarget.open });
    }} className="border-t border-border text-sm">
      <summary className="min-h-11 cursor-pointer rounded-lg py-3 font-semibold focus-visible:outline-2 focus-visible:outline-primary-active">
        Import format <span className="ml-2 font-normal text-muted">{mode === "structured" ? "Strict Structured · One line per flashcard" : mode === "enhanced" ? "Enhanced TSV · Four columns" : current && detected
          ? `Classic · ${separatorName(detected.field)} + ${separatorName(detected.record)}` : draft.auto ? "Classic · Automatic" : "Classic · Manual"}</span>
      </summary>
      <div className="grid gap-3 pb-2">
        <label className="grid gap-1">Format
          <select className={control} value={mode} onChange={event => update({ mode: event.target.value as PasteDraft["mode"] })}>
            <option value="structured">Strict Structured</option><option value="enhanced">Enhanced TSV</option><option value="classic">Classic</option>
          </select>
        </label>
        {mode === "structured" ? <p className="text-muted">One physical line with [Question], [Answer], [Hint] and [Explanation]. Keep all four labels. Custom Choices add [A] through [D] before [Answer] and may add [Review] after it.</p> : mode === "enhanced" ? <p className="text-muted">Separate Question, Answer, Hint and Explanation with tabs. Keep empty columns.</p> : <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className={checkClass} checked={draft.auto} onChange={event => update({ auto: event.target.checked })} />Detect separators automatically</label>}
        {mode === "classic" && !draft.auto && <div className="grid gap-3 @[32rem]:grid-cols-2">
          <label className="grid gap-1">Between question and answer
            <select className={control} value={draft.field} onChange={event => update({ field: event.target.value })}>
              <option value={"\t"}>Tab</option><option value=",">Comma</option><option value="|">Vertical bar</option><option value="custom">Custom</option>
            </select>
            {draft.field === "custom" && <input className={control} aria-label="Custom question and answer separator" value={draft.customField}
              onChange={event => update({ customField: event.target.value })} />}
          </label>
          <label className="grid gap-1">Between cards
            <select className={control} value={draft.record} onChange={event => update({ record: event.target.value })}>
              <option value={"\n"}>New line</option><option value=";">Semicolon</option><option value="custom">Custom</option>
            </select>
            {draft.record === "custom" && <input className={control} aria-label="Custom card separator" value={draft.customRecord}
              onChange={event => update({ customRecord: event.target.value })} />}
          </label>
        </div>}
        <p className="text-muted">For a list card, start the question content with <code>[ENUMERATION]</code> and separate its answers with semicolons. Paste up to {(PASTE_BYTE_LIMIT / 1_000_000).toLocaleString()} MB.</p>
      </div>
    </details>
    {current && draft.text && parsed.error && <p id="paste-error" role="alert" className={errorClass}>{parsed.error}</p>}
    {current && parsed.suggestedFormat && <Button variant="outline" onClick={() => update({ mode: parsed.suggestedFormat })}>
      Switch to {parsed.suggestedFormat === "structured" ? "Strict Structured" : parsed.suggestedFormat === "enhanced" ? "Enhanced TSV" : "Classic"}
    </Button>}
    {current && mode === "classic" && parsed.suggestedFormat === "enhanced" && <Button variant="outline"
      onClick={() => update({ auto: false, field: "\t", record: "\n", literalTabs: true })}>Keep extra tabs in Classic answers</Button>}
    {current && repairs.length > 0 && <div className={errorClass}>
      <p>Edit or clear invalid learning support before saving these flashcards.</p>
      <ul className="list-disc pl-5">{repairs.map(card => <li key={card.row}>Line {card.row}. {card.supportIssue?.error}</li>)}</ul>
    </div>}
    {current && parsed.issues.length > 0 && <div id="paste-issues" className={errorClass}>
      <details><summary className="min-h-11 cursor-pointer py-2 font-semibold">{parsed.issues.length} {parsed.issues.length === 1 ? "entry needs" : "entries need"} attention</summary>
        <ul className="list-disc pl-5">{parsed.issues.map(issue => <li key={issue.row}>Line {issue.row}. {issue.message}</li>)}</ul>
      </details>
      {!!count && !parsed.error && <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className={checkClass} checked={draft.excludeInvalid} onChange={event => change({ ...draft, excludeInvalid: event.target.checked })} />Exclude these rows and review the valid cards
      </label>}
    </div>}
    {error && <div role="alert" className={errorClass}>
      <p>{error}</p>
      {signIn && <a href="/login" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline">Sign in again in a new tab</a>}
    </div>}
    <div className={actions}>
      <Button disabled={blocked} onClick={() => review(draft.text, format, draft.excludeInvalid)}>Review Flashcards</Button>
      <Button variant="outline" onClick={cancel}>Cancel</Button>
    </div>
    <Modal open={confirm} onClose={() => setConfirm(false)} presentation="editorial" action="confirmation" alert title="Clear pasted text?"
      footer={<><button type="button" className={modalCancelClass} onClick={() => setConfirm(false)}>Keep text</button>
        <button type="button" className={modalDangerClass} onClick={() => { update({ text: "" }); setConfirm(false); }}>Clear text</button></>}>
      <p className="text-sm text-muted">This removes the text from this editor.</p>
    </Modal>
    <Modal open={configure} onClose={() => setConfigure(false)} presentation="editorial" action="information" title="Customize your prompt"
      footer={<><button type="button" className={modalCancelClass} onClick={() => setConfigure(false)}>Cancel</button><Button onClick={copyPrompt}>{mode !== "structured" && draft.text.trim() ? "Switch Format and Copy" : "Copy AI Prompt"}</Button></>}>
      <div className="space-y-3 text-sm leading-6">
        {([
          { name: "generation", label: "Generation mode", value: exam, change: setExam, options: [
            ["Standard Active Recall", "Build knowledge through recall of concepts, facts, rules and processes."],
            ["Exam-Style Practice", "Apply what you know with question-specific choices and compatible review formats."],
          ] },
          { name: "coverage", label: "Content coverage", value: comprehensive, change: setComprehensive, options: [
            ["Study Materials Only", "Use the supplied learning materials."],
            ["Comprehensive Topic Coverage", "Cover core concepts, rules, exceptions, common mistakes and applications."],
          ] },
        ] as const).map(group => <fieldset key={group.name} className="min-w-0 space-y-2">
          <legend className="font-semibold">{group.label}</legend>
          {group.options.map(([label, description], index) => <label key={label} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl bg-background p-3">
            <input type="radio" name={group.name} checked={group.value === Boolean(index)} onChange={() => group.change(Boolean(index))}
              className="mt-1 size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-primary-hover" />
            <span className="min-w-0 font-semibold">{label}<span className="block font-normal text-muted">{description}</span></span>
          </label>)}
        </fieldset>)}
        <p className="font-semibold">Questions and answers · Required</p>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className={checkClass} checked={hints} onChange={event => setHints(event.target.checked)} />Hints · Short recall clues</label>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className={checkClass} checked={explanations} onChange={event => setExplanations(event.target.checked)} />Explanations · Simple background for understanding the concept</label>
        <p className="text-muted">Strict Structured · One line per flashcard. All four field labels are included even when optional content is empty.</p>
        {mode !== "structured" && draft.text.trim() && <p className="text-muted">Copying switches this draft to Strict Structured and keeps all pasted text.</p>}
        {showPrompt && <textarea readOnly aria-label="AI prompt" value={aiPrompt} className="min-h-56 w-full rounded-xl border border-border p-3 text-sm leading-6" onFocus={event => event.target.select()} />}
      </div>
    </Modal>
  </ScrollReveal>;
}
