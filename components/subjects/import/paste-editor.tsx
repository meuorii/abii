"use client";

import { useEffect, useMemo, useState } from "react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { Button } from "@/components/ui/button";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import { ENUM_MAX_ITEMS, ENUM_MIN_ITEMS, MAX_ENUM_ANSWER_LENGTH, MAX_ENUM_ITEM_LENGTH, MAX_QUIZ_ANSWER_LENGTH } from "@/lib/quiz/config";
import { PASTE_BYTE_LIMIT, parsePaste, type PasteFormat } from "@/lib/smart-import/paste-parser";
import { actions, checkClass, errorClass, heading, pasteCanvas, utility } from "./layout";

const aiPrompt = [
  "Read the entire study material and cover every meaningful concept, definition, relationship, fact and important list across all sections. Use the source’s terminology, omit unsupported claims, and remove duplicates, including questions that recall the same fact in different words.",
  "Use question-first, answer-second active recall. For definitions, put the description in the question and ask for the term. Keep the answer term out of the question. Make each question self-contained by naming the relevant subject or context, and make the expected answer unambiguous.",
  `For a Standard card, write an unmarked question, one literal tab, and one concise answer. Keep Standard answers at or below ${MAX_QUIZ_ANSWER_LENGTH} characters. Example:\nWhat process converts light energy into chemical energy in plants?\tPhotosynthesis`,
  `For an Enumeration card, start the question with the exact prefix [ENUMERATION] and a space. Ask for a coherent set from the source and state the exact number of answers expected. After one literal tab, separate the answers with semicolons. Supply ${ENUM_MIN_ITEMS}–${ENUM_MAX_ITEMS} unique items, at most ${MAX_ENUM_ITEM_LENGTH} characters per item and ${MAX_ENUM_ANSWER_LENGTH} characters total once joined with newlines. Count one newline between items. Keep numbering, bullets, commas, semicolons, tabs and line breaks out of individual items. Example:\n[ENUMERATION] What are the three common states of matter?\tSolid;Liquid;Gas`,
  "Use one physical line per flashcard, exactly one literal tab between question and answer, and no other tabs. Return only the flashcards in one plain-text code block. Omit headings, blank lines, tables, row numbering, commentary and files.",
].join("\n\n");
const control = "min-h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-primary-active";
export type PasteDraft = { text: string; auto: boolean; field: string; record: string; customField: string; customRecord: string; excludeInvalid: boolean; expanded: boolean };
export const initialPaste: PasteDraft = { text: "", auto: true, field: "\t", record: "\n", customField: "", customRecord: "", excludeInvalid: false, expanded: false };

export function PasteEditor({ draft, change, review, cancel, error, signIn }: {
  draft: PasteDraft;
  change: (draft: PasteDraft) => void;
  review: (text: string, format: PasteFormat, excludeInvalid: boolean) => void;
  cancel: () => void;
  error: string; signIn: boolean;
}) {
  const [preview, setPreview] = useState(draft.text);
  const [confirm, setConfirm] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const { toast } = useToast();
  useEffect(() => {
    const handle = setTimeout(() => setPreview(draft.text), 180);
    return () => clearTimeout(handle);
  }, [draft.text]);

  const field = draft.field === "custom" ? draft.customField : draft.field;
  const record = draft.record === "custom" ? draft.customRecord : draft.record;
  const format = useMemo<PasteFormat>(() => draft.auto ? "auto" : { field, record }, [draft.auto, field, record]);
  const parsed = useMemo(() => parsePaste(preview, format), [preview, format]);
  const current = preview === draft.text;
  const detected = parsed.detected;
  const separatorName = (value: string) => ({ "\t": "Tab", "\n": "New line", ",": "Comma", "|": "Vertical bar", ";": "Semicolon" }[value] ?? "Custom");
  const count = parsed.cards.length;
  const blocked = !current || !count || Boolean(parsed.error) || Boolean(parsed.issues.length && !draft.excludeInvalid);

  function update(patch: Partial<PasteDraft>) {
    change({ ...draft, excludeInvalid: false, ...patch });
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(aiPrompt);
      toast({ kind: "success", title: "Prompt copied" });
    } catch {
      toast({ kind: "error", title: "Clipboard unavailable", message: "Select and copy the prompt manually." });
      setShowPrompt(true);
    }
  }

  return <ScrollReveal className={utility} preset="card" rootMargin="0px" amount={0.01} revealOnFocus>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h2 className={heading}>Paste your flashcards</h2>
      <Button variant="outline" onClick={copyPrompt}>Copy AI Prompt</Button>
    </header>
    <label htmlFor="paste-flashcards" className="block text-sm text-muted">Paste prepared questions and answers from your notes or AI assistant.</label>
    <textarea id="paste-flashcards" value={draft.text} onChange={event => update({ text: event.currentTarget.value })}
      className={pasteCanvas} placeholder="Paste your flashcards here…" spellCheck={false}
      aria-invalid={current && Boolean(draft.text && (parsed.error || parsed.issues.length))}
      aria-describedby={`paste-detected${current && draft.text && parsed.error ? " paste-error" : ""}${current && parsed.issues.length ? " paste-issues" : ""}`} />
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p id="paste-detected" role="status" className="text-sm text-muted">{current ? `${count} ${count === 1 ? "flashcard" : "flashcards"} detected` : "Checking format…"}</p>
      <Button variant="ghost" disabled={!draft.text} onClick={() => draft.text.trim() ? setConfirm(true) : update({ text: "" })}>Clear</Button>
    </div>
    <details open={draft.expanded} onToggle={event => {
      if (event.currentTarget.open !== draft.expanded) change({ ...draft, expanded: event.currentTarget.open });
    }} className="border-t border-border text-sm">
      <summary className="min-h-11 cursor-pointer rounded-lg py-3 font-semibold focus-visible:outline-2 focus-visible:outline-primary-active">
        Import format <span className="ml-2 font-normal text-muted">{current && detected
          ? `${separatorName(detected.field)} + ${separatorName(detected.record)}` : draft.auto ? "Automatic" : "Manual"}</span>
      </summary>
      <div className="grid gap-3 pb-2">
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className={checkClass} checked={draft.auto} onChange={event => update({ auto: event.target.checked })} />Detect separators automatically</label>
        {!draft.auto && <div className="grid gap-3 @[32rem]:grid-cols-2">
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
        <p className="text-muted">Separate questions and answers with tabs and start each card on a new line. For a list card, start the question with <code>[ENUMERATION]</code> and separate its answers with semicolons. Paste up to {(PASTE_BYTE_LIMIT / 1_000_000).toLocaleString()} MB.</p>
      </div>
    </details>
    {current && draft.text && parsed.error && <p id="paste-error" role="alert" className={errorClass}>{parsed.error}</p>}
    {current && parsed.issues.length > 0 && <div id="paste-issues" className={errorClass}>
      <details><summary className="min-h-11 cursor-pointer py-2 font-semibold">{parsed.issues.length} {parsed.issues.length === 1 ? "entry needs" : "entries need"} attention</summary>
        <ul className="list-disc pl-5">{parsed.issues.map(issue => <li key={issue.row}>Row {issue.row} · {issue.message}</li>)}</ul>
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
    <Modal open={showPrompt} onClose={() => setShowPrompt(false)} presentation="editorial" action="information" title="Copy the prompt"
      footer={<button type="button" className={modalCancelClass} onClick={() => setShowPrompt(false)}>Done</button>}>
      <textarea readOnly aria-label="AI prompt" value={aiPrompt} className="min-h-56 w-full rounded-xl border border-border p-3 text-sm leading-6" onFocus={event => event.target.select()} />
    </Modal>
  </ScrollReveal>;
}
