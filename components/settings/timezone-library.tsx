"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { SettingsLibrary, libraryTriggerClass } from "./settings-library";
import { settingsLayout as layout } from "./settings-layout";
import { searchTimezones, studyTimezones, timezoneLabel } from "./study-preferences-state";

export function TimezoneLibrary({ value, disabled, onSelect }: { value: string; disabled: boolean; onSelect: (value: string) => void }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const activeOption = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(-1);
  const zones = useMemo(() => studyTimezones(value), [value]);
  const matches = searchTimezones(zones, query);
  const close = useCallback((focus: boolean) => {
    setOpen(false);
    if (focus) trigger.current?.focus({ preventScroll: true });
  }, []);

  function choose(zone: string) {
    onSelect(zone);
    close(true);
  }

  function show() {
    setQuery("");
    setIndex(-1);
    setOpen(true);
  }

  return <>
    <span id={id + "-label"} className={layout.label}>Study timezone</span>
    <div className="min-w-0">
      <button type="button" ref={trigger} aria-label={"Study timezone: " + value} aria-describedby={id + "-help"} aria-expanded={open}
        aria-controls={open ? id : undefined} disabled={disabled} className={libraryTriggerClass}
        onClick={() => open ? close(true) : show()} onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) { event.preventDefault(); show(); }
          if (event.key === "Escape" && open) { event.preventDefault(); close(true); }
        }}>
        <span>{value}</span><ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted" />
      </button>
      {open && <SettingsLibrary id={id} label="Timezone library" trigger={trigger} onDismiss={close}>
        <div className="sticky top-0 z-10 bg-surface p-1">
          <input ref={search} data-library-focus role="combobox" aria-label="Search timezones" aria-expanded="true" aria-autocomplete="list"
            aria-controls={id + "-options"} aria-activedescendant={index >= 0 ? id + "-option-" + index : undefined}
            className={layout.input} autoComplete="off" spellCheck={false} value={query} placeholder="Search timezones"
            onChange={(event) => { setQuery(event.target.value); setIndex(-1); }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || !matches.length) return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const next = index < 0 ? (event.key === "ArrowDown" ? 0 : matches.length - 1) :
                  (index + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length;
                setIndex(next);
                requestAnimationFrame(() => activeOption.current?.scrollIntoView({ block: "nearest" }));
              } else if (event.key === "Enter" && matches[index >= 0 ? index : 0]) {
                event.preventDefault();
                choose(matches[index >= 0 ? index : 0]);
              }
            }} />
          <p className="sr-only" role="status">{matches.length} timezones found.</p>
          {query && <button type="button" className="min-h-11 rounded-lg px-2 text-sm font-medium text-foreground underline focus-visible:outline-2 focus-visible:outline-primary-hover"
            onClick={() => { setQuery(""); setIndex(-1); search.current?.focus(); }}>Clear search</button>}
        </div>
        {matches.length === 0 && <p className="p-3 text-sm text-muted">No timezones match. Try a city name or an IANA identifier.</p>}
        <div role="listbox" aria-label="Timezones" id={id + "-options"}>
          {matches.map((zone, position) => (
            <button key={zone} ref={position === index ? activeOption : undefined} id={id + "-option-" + position}
              type="button" role="option" aria-selected={zone === value} tabIndex={-1} onClick={() => choose(zone)}
              className={"flex min-h-14 w-full min-w-0 items-center justify-between gap-2 rounded-xl p-2.5 text-left aria-[selected=false]:hover:bg-surface-hover aria-selected:bg-secondary-surface" + (position === index ? " outline-2 -outline-offset-2 outline-primary-active" : "")}>
              <span className="min-w-0 wrap-anywhere"><span className="block text-sm font-medium">{timezoneLabel(zone)}</span><span className={layout.help}>{zone}</span></span>
              {zone === value && <Check aria-hidden="true" className="size-4 shrink-0 text-foreground" />}
            </button>
          ))}
        </div>
      </SettingsLibrary>}
    </div>
    <p id={id + "-help"} className={layout.help}>Used for study days, streaks, and reminders.</p>
  </>;
}
