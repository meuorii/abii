"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Search, type LucideIcon } from "lucide-react";
import { layoutLibraryMenu, searchLibrary } from "./review-setup-state";
import { libraryTrigger } from "./review-layout";

type LibraryOption = { id: string; name: string; flashcardCount: number; dueCardCount?: number };

const libraryFocus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-active";

export function LibrarySelect({ label, icon: Icon, placeholder, options, value, onSelect, disabled = false }: {
  label: string;
  icon: LucideIcon;
  placeholder: string;
  options: readonly LibraryOption[];
  value: string;
  onSelect: (value: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const activeOption = useRef<HTMLLIElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState(value);
  const matches = searchLibrary(options, query);
  const selected = options.find(option => option.id === value);
  const currentIndex = matches.findIndex(option => option.id === activeId);
  const activeIndex = currentIndex < 0 ? 0 : currentIndex;

  function dismiss(restoreFocus = false) {
    menu.current?.hidePopover();
    setOpen(false);
    if (restoreFocus) trigger.current?.focus({ preventScroll: true });
  }

  function show(last = false) {
    if (disabled) return;
    setQuery("");
    setActiveId(selected?.id ?? (last ? options.at(-1)?.id : options[0]?.id) ?? "");
    setOpen(true);
  }

  function choose(option: LibraryOption) {
    dismiss(true);
    onSelect(option.id);
  }

  useLayoutEffect(() => {
    const anchor = trigger.current;
    const popup = menu.current;
    if (!open || !anchor || !popup) return;
    if (disabled) {
      popup.hidePopover();
      setOpen(false);
      return;
    }

    function position() {
      if (!anchor || !popup) return;
      const viewport = window.visualViewport;
      const placement = layoutLibraryMenu(anchor.getBoundingClientRect(), {
        left: viewport?.offsetLeft ?? 0, top: viewport?.offsetTop ?? 0,
        width: viewport?.width ?? document.documentElement.clientWidth, height: viewport?.height ?? window.innerHeight,
      });
      popup.style.left = placement.left + "px";
      popup.style.width = placement.width + "px";
      popup.style.maxHeight = placement.maxHeight + "px";
      popup.style.top = placement.above ? "auto" : placement.edge + "px";
      popup.style.bottom = placement.above ? window.innerHeight - placement.edge + "px" : "auto";
    }

    position();
    popup.showPopover();
    search.current?.focus({ preventScroll: true });

    function onOutside(event: PointerEvent) {
      if (!event.composedPath().includes(anchor!) && !event.composedPath().includes(popup!)) dismiss();
    }

    document.addEventListener("pointerdown", onOutside);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", position);
    viewport?.addEventListener("scroll", position);
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) dismiss();
    });
    observer?.observe(anchor);
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(position);
    resize?.observe(anchor);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
      viewport?.removeEventListener("resize", position);
      viewport?.removeEventListener("scroll", position);
      observer?.disconnect();
      resize?.disconnect();
      popup.hidePopover();
    };
  }, [open, disabled]);

  useLayoutEffect(() => {
    if (!open || !list.current || !activeOption.current) return;
    const bounds = list.current.getBoundingClientRect();
    const item = activeOption.current.getBoundingClientRect();
    if (item.top < bounds.top) list.current.scrollTop += item.top - bounds.top;
    if (item.bottom > bounds.bottom) list.current.scrollTop += item.bottom - bounds.bottom;
  }, [activeIndex, open, query]);

  function handleSearchKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" || (event.key === "Tab" && event.shiftKey)) {
      event.preventDefault();
      event.stopPropagation();
      dismiss(true);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const next = matches[(activeIndex + direction + matches.length) % matches.length];
      if (next) setActiveId(next.id);
    } else if (event.key === "Enter" && matches[activeIndex]) {
      event.preventDefault();
      choose(matches[activeIndex]);
    }
  }

  return (
    <div className="min-w-0">
      <span id={id + "-label"} className="block text-sm font-semibold">{label}</span>
      <button ref={trigger} type="button" disabled={disabled} aria-label={label + ": " + (selected?.name ?? placeholder)}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id + "-options" : undefined}
        onClick={() => open ? dismiss(true) : show()}
        onKeyDown={event => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            show(event.key === "ArrowUp");
          }
        }}
        className={libraryTrigger + " " + libraryFocus + " mt-1 text-left text-sm hover:bg-surface-hover active:bg-secondary-surface aria-expanded:bg-secondary-surface disabled:cursor-not-allowed disabled:opacity-60 motion-safe:transition-[background-color,scale] motion-safe:duration-200 motion-safe:active:scale-[.99]"}>
        <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
        <span className={"min-w-0 flex-1 [overflow-wrap:anywhere] " + (selected ? "text-foreground" : "text-muted")}>{selected?.name ?? placeholder}</span>
        <ChevronDown aria-hidden="true" className={"size-4 shrink-0 text-muted motion-safe:transition-transform motion-safe:duration-200 " + (open ? "motion-safe:rotate-180" : "")} />
      </button>
      <div ref={menu} popover="manual" inert={!open} onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== trigger.current) dismiss();
      }}
        className="fixed inset-auto m-0 min-w-0 flex-col overflow-hidden rounded-2xl bg-surface font-sans text-foreground opacity-0 shadow-[0_8px_26px_rgba(111,58,79,.17)] transition-[opacity,display,overlay] transition-discrete duration-180 open:flex open:opacity-100 starting:open:opacity-0 motion-safe:translate-y-1 motion-safe:open:translate-y-0 motion-safe:starting:open:translate-y-1 motion-safe:transition-[translate,opacity,display,overlay]">
        <div className="relative shrink-0 border-b border-border p-2">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-4 -translate-y-1/2 text-muted" />
          <input ref={search} type="text" role="combobox" aria-label={"Search " + label.toLowerCase() + "s"}
            aria-autocomplete="list" aria-expanded={open} aria-controls={id + "-options"}
            aria-activedescendant={open && matches.length ? id + "-option-" + activeIndex : undefined}
            autoComplete="off" value={query} placeholder={"Search " + label.toLowerCase() + "s…"}
            onChange={event => { setQuery(event.target.value); setActiveId(""); }} onKeyDown={handleSearchKeys}
            className={"min-h-11 w-full rounded-xl bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted " + libraryFocus} />
        </div>
        {!matches.length && <p role="status" className="px-4 py-3 text-sm text-muted">No matching {label.toLowerCase()}s.</p>}
        <ul ref={list} id={id + "-options"} role="listbox" aria-labelledby={id + "-label"} className="min-h-0 overflow-y-auto p-2 [scrollbar-gutter:stable]">
          {matches.map((option, index) => (
            <li key={option.id} id={id + "-option-" + index} ref={activeIndex === index ? activeOption : undefined}
              role="option" aria-selected={option.id === value} onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}
              className={"flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-2 py-2 text-sm aria-[selected=false]:hover:bg-surface-hover active:bg-secondary-surface aria-selected:bg-secondary-surface" + (activeIndex === index ? " outline-2 -outline-offset-2 outline-primary-active" : "")}>
              <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <span className="block font-medium">{option.name}</span>
                <span className="block text-xs text-muted">{option.flashcardCount} {option.flashcardCount === 1 ? "flashcard" : "flashcards"}{option.dueCardCount !== undefined && " · " + option.dueCardCount + " due"}</span>
              </span>
              {option.id === value && <Check aria-hidden="true" className="size-4 shrink-0 text-foreground" />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
