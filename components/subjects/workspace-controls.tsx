
"use client";

import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { EntranceReady } from "@/components/motion/learner-motion-context";

import { learnerUnderlineState } from "@/components/ui/learner-underline-state";
import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Ellipsis, Search } from "lucide-react";
import { Button, buttonClassNames } from "@/components/ui/button";
import { useScrollRoot } from "@/components/motion/scroll-root-context";
import { resetCollectionPage } from "@/lib/subjects/workspace";

export { collectionGrid, toolbarClass, controlClass } from "./workspace-layout";
import { controlClass } from "./workspace-layout";

type CollectionState = { query: string; sort: string; filter: string; type: string; page: number };
const defaults: CollectionState = { query: "", sort: "", filter: "all", type: "all", page: 1 };

export function useWorkspaceState<T extends object>(scope: string, initial: T, override?: Partial<T>) {
  const key = `abii:subjects-v3:${scope}`;
  const config = useRef({ initial, override });
  const [state, setState] = useState(initial);
  useLayoutEffect(() => {
    const { initial, override } = config.current;
    try {
      const stored: unknown = JSON.parse(sessionStorage.getItem(key) ?? "null");
      const restored = { ...initial };
      if (stored && typeof stored === "object") {
        for (const field of Object.keys(initial) as (keyof T)[]) {
          const value = (stored as Partial<T>)[field];
          if (typeof value === typeof initial[field]) restored[field] = value as T[keyof T];
        }
      }
      const next = { ...restored, ...override };
      setState(next);
      if (override) sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      setState({ ...initial, ...override });
    }
  }, [key]);
  function update(patch: Partial<T>) {
    const next = { ...state, ...patch };
    setState(next);
    try { sessionStorage.setItem(key, JSON.stringify(next)); } catch { /* Storage may be unavailable. */ }
  }
  return [state, update] as const;
}

export function useCollection(scope: string) {
  const [state, update] = useWorkspaceState(scope, defaults);
  const toolbar = useRef<HTMLDivElement>(null);
  const scrollRoot = useScrollRoot();
  return {
    state,
    change: (patch: Partial<CollectionState>) => update(resetCollectionPage(patch)),
    clear: () => update(defaults),
    toolbar,
    pagination: {
      page: state.page,
      onPageChange: (page: number) => update({ page }),
      onPageNavigate: () => {
        const target = toolbar.current;
        const root = scrollRoot?.current;
        if (!target) return;
        if (!root) {
          target.scrollIntoView({ block: "start", behavior: "auto" });
          return;
        }
        root.scrollTo({ top: root.scrollTop + target.getBoundingClientRect().top - root.getBoundingClientRect().top - 16, behavior: "auto" });
      },
    },
  };
}

export function CollectionSearch({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="relative w-full min-w-0 @[34rem]:w-auto @[34rem]:flex-[1_1_12rem]">
    <span className="sr-only">{label}</span>
    <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
    <input type="search" className={`${controlClass} w-full pl-9`} placeholder={`${label}…`} value={value} onChange={event => onChange(event.target.value)} />
  </label>;
}

export function CollectionSelect({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return <select aria-label={label} className={`${controlClass} flex-[1_1_8rem] @[34rem]:flex-none`} value={value} onChange={event => onChange(event.target.value)}>{children}</select>;
}

export function WorkspaceTabs<T extends string>({ tabs, active, onChange, actions }: {
  tabs: readonly { id: T; label: string }[];
  active: T;
  onChange: (tab: T) => void;
  actions?: ReactNode;
}) {
  return <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-border">
    <div role="tablist" aria-label="Workspace views" className="flex min-w-0 flex-wrap gap-x-4 sm:gap-x-6">
      {tabs.map(({ id, label }, index) => <button key={id} id={`tab-${id}`} type="button" role="tab" aria-controls={`panel-${id}`} aria-selected={active === id} tabIndex={active === id ? 0 : -1}
        onClick={() => onChange(id)}
        onKeyDown={event => {
          const end = tabs.length - 1;
          const next = event.key === "ArrowRight" ? (index + 1) % tabs.length : event.key === "ArrowLeft" ? (index + end) % tabs.length : event.key === "Home" ? 0 : event.key === "End" ? end : -1;
          if (next < 0) return;
          event.preventDefault();
          onChange(tabs[next].id);
          document.getElementById(`tab-${tabs[next].id}`)?.focus();
        }}
        className={`min-h-11 border-b-2 px-1 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover ${active === id ? learnerUnderlineState.selected : learnerUnderlineState.idle}`}>{label}</button>)}
    </div>
    {actions && <div className="ml-auto flex flex-wrap gap-2 pb-2">{actions}</div>}
  </div>;
}

export function CollectionPanel({ id, active, children }: { id: string; active: boolean; children: ReactNode }) {
  return <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={!active}><EntranceReady ready={active}>{children}</EntranceReady></div>;
}

export function CollectionEmpty({ label, filtered, onClear }: { label: string; filtered: boolean; onClear: () => void }) {
  return <ScrollReveal preset="card" revealOnFocus className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center sm:p-10">
    <p className="font-semibold text-foreground">{filtered ? `No matching ${label}` : `No ${label} yet`}</p>
    {filtered && <Button variant="outline" className="mt-3" onClick={onClear}>Clear filters</Button>}
  </ScrollReveal>;
}

export function WorkspaceUnavailable({ reset, pending = false }: { reset: () => void; pending?: boolean }) {
  return <section role="alert" className="space-y-3 rounded-2xl border border-border bg-surface p-6">
    <h2 className="text-lg font-semibold">Study materials couldn’t load</h2>
    <p className="text-sm text-muted">Try loading this workspace again.</p>
    <Button variant="outline" disabled={pending} onClick={reset}>{pending ? "Trying again…" : "Try again"}</Button>
  </section>;
}

type Option = { label: string; run: () => void; disabledReason?: string } | { label: string; href: string; unavailable?: boolean };
const optionClass = "flex min-h-11 w-full items-center rounded-lg px-3 py-2 text-left text-sm wrap-anywhere text-foreground hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover";

export function Options({ label, actions, className = "", triggerContent }: {
  label: string; actions: Option[]; className?: string; triggerContent?: ReactNode;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const initialFocus = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  function items() {
    return Array.from(group.current?.querySelectorAll<HTMLElement>("a[href], button:enabled") ?? []);
  }
  useLayoutEffect(() => {
    if (!open) return;
    if (initialFocus.current !== null) {
      items().at(initialFocus.current)?.focus();
      initialFocus.current = null;
    }
    const close = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  return <div ref={root} data-options-open={open || undefined} className={`relative ${className}`} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (open && event.key === "Escape") { event.stopPropagation(); setOpen(false); trigger.current?.focus(); }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && !(open && (event.key === "Home" || event.key === "End"))) return;
    event.preventDefault();
    const backward = event.key === "ArrowUp" || event.key === "End";
    if (!open) {
      initialFocus.current = backward ? -1 : 0;
      setOpen(true);
      return;
    }
    const choices = items();
    const current = choices.findIndex(item => item === event.target);
    if (current < 0 || event.key === "Home" || event.key === "End") choices.at(backward ? -1 : 0)?.focus();
    else choices[(current + (backward ? -1 : 1) + choices.length) % choices.length]?.focus();
  }}>
    <button ref={trigger} type="button" aria-label={label} aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={event => {
        if (!open && event.detail === 0) initialFocus.current = 0;
        setOpen(!open);
      }} className={triggerContent ? buttonClassNames({ className: "w-full wrap-anywhere" }) : "grid size-11 place-items-center rounded-xl border border-border bg-background text-muted hover:bg-surface-hover aria-expanded:bg-secondary-surface aria-expanded:hover:bg-secondary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover"}>
      {triggerContent ?? <Ellipsis aria-hidden="true" className="size-5" />}
    </button>
    {open && <div ref={group} id={id} role="group" aria-label={label} className={`absolute right-0 top-full z-20 mt-1 rounded-xl border border-border bg-surface p-1 shadow-sm ${triggerContent ? "w-full @[34rem]:w-56" : "w-max max-w-[min(12rem,80vw)]"}`}>
      {actions.map(action => {
        if ("run" in action ? action.disabledReason : action.unavailable) return <button key={action.label} type="button" disabled className="block min-h-11 w-full px-3 py-2 text-left text-sm wrap-anywhere text-muted">
          {action.label}<span className="block text-xs">{"run" in action ? action.disabledReason : "Currently unavailable"}</span>
        </button>;
        if ("run" in action) return <button key={action.label} type="button" onClick={() => { trigger.current?.focus(); setOpen(false); action.run(); }} className={optionClass}>{action.label}</button>;
        return <Link key={action.label} href={action.href} prefetch={false} onClick={() => setOpen(false)} className={optionClass}>{action.label}</Link>;
      })}
    </div>}
  </div>;
}
