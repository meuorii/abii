"use client";

import type { GenerationPreferences } from "@/lib/smart-import/generation-policy";
import { useRef, useState } from "react";
import { Check, Circle, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { checkFile, stages, type Stage } from "./client";
import { actions, checkClass, dropArea, errorClass, heading, utility } from "./layout";
import { processingGrid } from "./steps";

function FileInfo({ file }: { file: File }) {
  return <div className="min-w-0">
    <p className="font-semibold [overflow-wrap:anywhere]">{file.name}</p>
    <p className="mt-1 text-sm text-muted">{file.name.split(".").pop()?.toUpperCase()} · {file.size.toLocaleString()} bytes</p>
  </div>;
}

export function Upload({ fileMB, onGenerate, cancel, onSelection }: {
  fileMB: number; onGenerate: (file: File, preferences: GenerationPreferences) => void; cancel: () => void; onSelection: (selected: boolean) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [exam, setExam] = useState(false);
  const [hints, setHints] = useState(true);
  const [explanations, setExplanations] = useState(true);
  const [consent, setConsent] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const browse = useRef<HTMLButtonElement>(null);

  function choose(files: FileList | null) {
    if (files && !files.length) return;
    const candidate = files?.[0];
    const reason = files && files.length > 1 ? "Choose just one file." : candidate && checkFile(candidate, fileMB);
    setError(reason ?? "");
    setFile(reason ? null : candidate ?? null);
    onSelection(Boolean(!reason && candidate));
    setConsent(false);
    if (picker.current) picker.current.value = "";
    browse.current?.focus();
  }

  return <ScrollReveal className={utility} preset="card" rootMargin="0px" amount={0.01} revealOnFocus>
    <header>
      <h2 className={heading}>Upload your document</h2>
      <p className="mt-1 text-sm text-muted">Choose one PDF, DOCX or PPTX with readable text.</p>
    </header>
    <div className={`${dropArea} ${dragging ? "border-primary bg-secondary-surface" : "border-border bg-background"}`}
      onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; setDragging(true); }}
      onDragLeave={event => { if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDragging(false); }}
      onDrop={event => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files); }}>
      <div aria-live="polite">
        {dragging ? <p className="font-semibold">Drop your file here</p> : file ? <FileInfo file={file} /> :
          <p className="font-semibold"><span className="hidden sm:inline">Drag and drop your file</span><span className="sm:hidden">Choose your document</span></p>}
      </div>
      <p id="file-rules" className="text-sm leading-5 text-muted">PDF · DOCX · PPTX<br />Up to {fileMB} MB · One file</p>
      <input hidden type="file" ref={picker} accept=".pdf,.docx,.pptx" aria-label="Choose a document"
        onChange={event => choose(event.currentTarget.files)} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button ref={browse} variant="outline" onClick={() => picker.current?.click()} aria-describedby={error ? "file-rules file-error" : "file-rules"}>
          {file ? "Replace file" : "Browse files"}
        </Button>
        {file && <Button variant="ghost" onClick={() => choose(null)}>Remove</Button>}
      </div>
    </div>
    {error && <p role="alert" id="file-error" className={errorClass}>{error}</p>}
    <details className="text-sm leading-6">
      <summary className="min-h-11 cursor-pointer rounded-lg py-2 font-semibold focus-visible:outline-2 focus-visible:outline-primary-active">
        Generation preferences <span className="ml-1 font-normal text-muted">{hints && explanations ? "Hints and explanations enabled" : hints ? "Hints only" : explanations ? "Explanations only" : "Questions and answers only"}</span>
      </summary>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className={checkClass} checked={exam} onChange={event => setExam(event.target.checked)} />Exam-Style Practice from this document</label>
      <div className="flex flex-wrap gap-x-6">
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className={checkClass} checked={hints} onChange={event => setHints(event.target.checked)} />Include hints</label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className={checkClass} checked={explanations} onChange={event => setExplanations(event.target.checked)} />Include explanations</label>
      </div>
    </details>
    <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6 text-muted">
      <input type="checkbox" checked={consent} onChange={event => setConsent(event.currentTarget.checked)}
        disabled={!file} className={`mt-1 ${checkClass}`} />
      <span>I have permission to send extracted text to Groq for AI processing. Abii discards the file and expires drafts and excerpts after 24 hours. Images and scans aren’t read.</span>
    </label>
    <details className="text-sm leading-6 text-muted">
      <summary className="min-h-11 cursor-pointer rounded-lg py-2.5 font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-primary-active">Document handling</summary>
      <p>Leave out private or sensitive information. Groq may keep safety logs for up to 30 days or longer if legally required, depending on account settings. A generation attempt uses your daily allowance once the provider request starts, even if you cancel.</p>
    </details>
    <div className={actions}>
      <Button disabled={!file || !consent} onClick={() => file && consent && onGenerate(file, { hints, explanations, exam })}>Generate Flashcards</Button>
      <Button variant="outline" onClick={cancel}>Cancel</Button>
    </div>
  </ScrollReveal>;
}

export function Processing({ file, stage, interruption, retry, cancel }: {
  file: File; stage: Stage; interruption: string; retry: () => void; cancel: () => void;
}) {
  const active = Object.keys(stages).indexOf(stage);
  const labels = ["Upload", "Extract", "Generate", "Validate"];
  return <ScrollReveal className={utility} preset="card" rootMargin="0px" revealOnFocus>
    <div className="flex items-center gap-3">
      {!interruption && <LoaderCircle aria-hidden="true" className="size-5 shrink-0 text-primary motion-safe:animate-spin" />}
      <h2 className={heading}>Creating your flashcards</h2>
    </div>
    <FileInfo file={file} />
    <ol className={processingGrid}>
      {labels.map((label, index) => <li key={label} aria-current={index === active ? "step" : undefined}
        className="grid min-h-24 min-w-0 content-center justify-items-center gap-1 p-2 text-center text-sm">
        {index < active ? <Check aria-hidden="true" className="size-4 text-success-text" /> : <Circle aria-hidden="true" className="size-4 text-muted" />}
        <span className={index === active ? "font-semibold" : "text-muted"}>{label}</span>
        <span className="text-xs text-muted">{index < active ? "Done" : index > active ? "Pending" : interruption ? "Last known step" : "Active"}</span>
      </li>)}
    </ol>
    <span className="sr-only" role="status">{interruption || stages[stage]}</span>
    {interruption && <p role="alert" className={errorClass}>{interruption} Last known step: {labels[active]}.</p>}
    <div className={actions}>
      {interruption && <Button onClick={retry}>Reconnect</Button>}
      <Button variant="outline" onClick={cancel}>Cancel import</Button>
    </div>
  </ScrollReveal>;
}
