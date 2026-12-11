"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Check, CheckCircle2, ChevronDown, CircleX, Flag, Play, Square, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast-provider";
import { rangeInputClassName } from "@/components/ui/range-input";
import { ABII_SOUNDS, getAbiiSoundOption, type SoundKind } from "@/lib/sound-catalog";
import { getAbiiSoundPreferences, playAbiiSound, resetAbiiSoundPreferences, setAbiiSoundEnabled, setAbiiSoundSelection, setAbiiSoundVolume, stopAbiiSound } from "@/lib/sounds";
import { SettingsLibrary, libraryTriggerClass } from "./settings-library";
import { SoundStudioSkeleton } from "./settings-placeholders";
import { SettingsSwitch } from "./settings-switch";
import { settingsLayout as layout } from "./settings-layout";

const events = [
  { kind: "correct", label: "Correct answer", description: "Plays after a correctly graded answer.", icon: CheckCircle2 },
  { kind: "wrong", label: "Incorrect answer", description: "Plays after an incorrectly graded answer.", icon: CircleX },
  { kind: "complete", label: "Review completed", description: "Plays when you finish a review.", icon: Flag },
] as const;

type Preview = { kind: SoundKind; variant: string; source: "selection" | "candidate"; state: "starting" | "playing" };

function SoundEvent({ event, selected, enabled, audible, open, preview, toggle, dismiss, select, play }: {
  event: (typeof events)[number]; selected: string; enabled: boolean; audible: boolean; open: boolean; preview: Preview | null;
  toggle: (kind: SoundKind) => void; dismiss: (kind: SoundKind) => void; select: (kind: SoundKind, id: string) => void;
  play: (kind: SoundKind, variant: string, source: Preview["source"]) => void;
}) {
  const { kind, label, description, icon: Icon } = event;
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const selectedOption = getAbiiSoundOption(kind, selected);
  const close = useCallback((focus: boolean) => {
    dismiss(kind);
    if (focus) trigger.current?.focus({ preventScroll: true });
  }, [dismiss, kind]);

  function previewButton(variant: string, name: string, source: Preview["source"]) {
    const active = preview?.kind === kind && preview.variant === variant && preview.source === source;
    const text = active ? (preview.state === "playing" ? "Stop " : "Cancel preview of ") : "Preview ";
    return <Button variant="outline" type="button" className={source === "selection" ? layout.soundPreview : "min-h-11! min-w-11! shrink-0 px-0!"}
      aria-label={text + name + " for " + label.toLowerCase()} disabled={!audible || variant === "silent"}
      onClick={() => play(kind, variant, source)}>
      {active && preview.state === "playing" ? <Square aria-hidden="true" className="size-4 text-foreground" /> :
        variant === "silent" ? <VolumeX aria-hidden="true" className="size-4 text-foreground" /> : <Play aria-hidden="true" className="size-4 text-foreground" />}
    </Button>;
  }

  return <div className={layout.field}>
    <h3 id={id + "-label"} className={layout.label}><Icon aria-hidden="true" className="mr-2 inline size-4 align-text-bottom text-muted" />{label}</h3>
    <p className={layout.description + " mt-0!"}>{description}</p>
    <div className="min-w-0">
      <div className={layout.soundControls}>
        <button type="button" ref={trigger} aria-label={label + " sound: " + selectedOption.label} aria-expanded={open}
          aria-controls={open ? id : undefined} className={libraryTriggerClass} disabled={!enabled} onClick={() => toggle(kind)}>
          <span>{selectedOption.label}</span><ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted" />
        </button>
        {previewButton(selectedOption.id, selectedOption.label, "selection")}
      </div>
      {open && <SettingsLibrary id={id} label={label + " sound library"} trigger={trigger} onDismiss={close}>
        <ul className="grid gap-1">{ABII_SOUNDS[kind].map((option) => (
          <li key={option.id} className={"flex min-h-16 min-w-0 items-center gap-2 rounded-xl p-1.5 " + (option.id === selected ? "bg-secondary-surface" : "")}>
            <button type="button" data-library-focus={option.id === selected ? true : undefined} aria-pressed={option.id === selected}
              className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-1.5 text-left hover:bg-surface-hover aria-pressed:hover:bg-secondary-surface focus-visible:outline-2 focus-visible:outline-primary-hover"
              onClick={() => { select(kind, option.id); close(true); }}>
              <span className="min-w-0 wrap-anywhere"><span className="block text-sm font-medium">{option.label}</span><span className={layout.help}>{option.description}</span></span>
              {option.id === selected ? <Check aria-hidden="true" className="size-4 shrink-0" /> : option.id === "silent" ? <VolumeX aria-hidden="true" className="size-4 shrink-0 text-muted" /> : null}
            </button>
            {previewButton(option.id, option.label, "candidate")}
          </li>
        ))}</ul>
      </SettingsLibrary>}
    </div>
  </div>;
}

export function SoundStudio() {
  const { toast } = useToast();
  const [preferences, setPreferences] = useState<ReturnType<typeof getAbiiSoundPreferences> | null>(null);
  const [open, setOpen] = useState<SoundKind | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const owner = useRef(Symbol("Settings preview")).current;
  const current = useRef<Preview | null>(null);
  const request = useRef(0);

  useEffect(() => {
    setPreferences(getAbiiSoundPreferences());
    return () => { request.current += 1; stopAbiiSound(owner); };
  }, [owner]);

  const stop = useCallback(() => {
    request.current += 1;
    stopAbiiSound(owner);
    current.current = null;
    setPreview(null);
  }, [owner]);

  const dismiss = useCallback((kind: SoundKind) => {
    if (current.current?.kind === kind && current.current.source === "candidate") stop();
    setOpen((value) => value === kind ? null : value);
  }, [stop]);

  function refresh() { setPreferences(getAbiiSoundPreferences()); }

  function reportSaved(title: string, message?: string) {
    const next = getAbiiSoundPreferences();
    setPreferences(next);
    if (next.persisted) toast({ kind: "success", title, message });
    else toast({
      kind: "warning",
      title: "Sound changes may only last this session",
      message: "Browser storage couldn’t save all sound preferences.",
    });
  }

  function play(kind: SoundKind, variant: string, source: Preview["source"]) {
    const active = current.current;
    if (active?.kind === kind && active.variant === variant && active.source === source) { stop(); return; }
    stop();
    const token = ++request.current;
    playAbiiSound(kind, { variant, owner, onState(state) {
      if (token !== request.current) return;
      const next: Preview | null = state === "starting" || state === "playing" ? { kind, variant, source, state } : null;
      current.current = next;
      setPreview(next);
      if (state === "unavailable") toast({ kind: "info", title: "Audio preview unavailable", message: "This browser couldn’t start audio." });
      if (state === "failed") toast({ kind: "error", title: "Couldn’t play the audio preview", message: "Try playing it again." });
    } });
  }

  if (!preferences) return <SoundStudioSkeleton />;
  const { enabled, volume, choices, persisted } = preferences;
  const atDefaults = enabled && volume === 42 && Object.values(choices).every((choice) => choice === "classic");

  return <>
    <div className="flex items-center justify-between gap-4">
      <div><p id="sound-enable-label" className={layout.label}>Sound effects</p><p className={layout.help}>Use audio feedback during review.</p></div>
      <SettingsSwitch checked={enabled} labelledBy="sound-enable-label" onToggle={() => {
        if (enabled) { stop(); setOpen(null); }
        setAbiiSoundEnabled(!enabled);
        reportSaved("Sound effects preference saved", enabled ? "Sound effects are off." : "Sound effects are on.");
      }} />
    </div>
    <div className="mt-5">
      <label htmlFor="quizSoundVolume" className={layout.label + " flex justify-between gap-3"}><span>Volume</span><span aria-hidden="true" className="tabular-nums text-muted">{volume}%</span></label>
      <input id="quizSoundVolume" aria-valuetext={volume + "%"} type="range" min={0} max={100} value={volume} disabled={!enabled}
        onChange={(event) => { const next = Number(event.target.value); if (next === 0) stop(); setAbiiSoundVolume(next); refresh(); }}
        className={rangeInputClassName + " mt-2 w-full disabled:opacity-60"} style={{ "--volume-progress": volume + "%" } as CSSProperties} />
    </div>
    <div className={layout.trio + " mt-6 border-t border-border pt-6"}>
      {events.map((event) => <SoundEvent key={event.kind} event={event} selected={choices[event.kind]} enabled={enabled}
        audible={enabled && volume > 0} open={open === event.kind} preview={preview} dismiss={dismiss}
        toggle={(kind) => { if (open) dismiss(open); if (open !== kind) setOpen(kind); }}
        select={(kind, variant) => {
          if (getAbiiSoundPreferences().choices[kind] === variant) return;
          if (current.current?.kind === kind) stop();
          setAbiiSoundSelection(kind, variant);
          reportSaved("Review sound preference saved", event.label);
        }} play={play} />)}
    </div>
    {preview?.state === "starting" && <p role="status" className={layout.help + " mt-3"}>Starting preview…</p>}
    <div className={layout.footer}>
      <p className={layout.help}>{persisted ? "Saved on this device." : "Sound changes that couldn’t be saved apply only for this session."}</p>
      <Button variant="ghost" className={layout.button + " self-start text-foreground!"} disabled={atDefaults} onClick={() => {
        stop(); setOpen(null); resetAbiiSoundPreferences(); reportSaved("Default sound preferences restored");
      }}>Reset to defaults</Button>
    </div>
  </>;
}
