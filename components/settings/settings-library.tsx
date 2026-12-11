"use client";

import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { layoutLibraryMenu } from "@/components/review/review-setup-state";

export function SettingsLibrary({ id, label, trigger, onDismiss, children }: {
  id: string; label: string; trigger: RefObject<HTMLButtonElement | null>;
  onDismiss: (restoreFocus: boolean) => void; children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const anchor = trigger.current;
    const menu = panel.current;
    if (!anchor || !menu) return;
    function position() {
      if (!anchor || !menu) return;
      const viewport = window.visualViewport;
      const width = viewport?.width ?? document.documentElement.clientWidth;
      const height = viewport?.height ?? window.innerHeight;
      const anchorRect = anchor.getBoundingClientRect();
      const anchored = typeof menu.showPopover === "function" && width >= 768 &&
        (anchor.closest("[data-settings-card]")?.clientWidth ?? 0) >= 590;
      if (!anchored) {
        if (menu.hasAttribute("popover")) menu.hidePopover();
        menu.removeAttribute("popover");
        for (const property of ["left", "top", "bottom", "width", "max-height"]) menu.style.removeProperty(property);
        return;
      }
      const placement = layoutLibraryMenu({
        left: anchorRect.left, top: anchorRect.top, bottom: anchorRect.bottom,
        width: Math.max(320, Math.min(360, anchorRect.width)),
      }, { left: viewport?.offsetLeft ?? 0, top: viewport?.offsetTop ?? 0, width, height });
      if (!menu.hasAttribute("popover")) menu.setAttribute("popover", "manual");
      menu.style.left = placement.left + "px";
      menu.style.width = placement.width + "px";
      menu.style.maxHeight = placement.maxHeight + "px";
      menu.style.top = placement.above ? "auto" : placement.edge + "px";
      menu.style.bottom = placement.above ? window.innerHeight - placement.edge + "px" : "auto";
      if (!menu.matches(":popover-open")) menu.showPopover();
    }
    function outside(event: PointerEvent | FocusEvent) {
      if (!anchor || !menu) return;
      const path = event.composedPath();
      if (!path.includes(anchor) && !path.includes(menu)) onDismiss(false);
    }
    position();
    menu.querySelector<HTMLElement>("[data-library-focus]")?.focus({ preventScroll: true });
    const viewport = window.visualViewport;
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    viewport?.addEventListener("resize", position);
    viewport?.addEventListener("scroll", position);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      viewport?.removeEventListener("resize", position);
      viewport?.removeEventListener("scroll", position);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      if (menu.hasAttribute("popover")) menu.hidePopover();
    };
  }, [onDismiss, trigger]);

  return (
    <div id={id} ref={panel} role="region" aria-label={label} onKeyDown={(event) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onDismiss(true); }
    }} className="mt-2 max-h-[min(320px,55dvh)] min-w-0 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-2 text-foreground [&:popover-open]:fixed [&:popover-open]:inset-auto [&:popover-open]:m-0">
      {children}
    </div>
  );
}

export const libraryTriggerClass = "flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 text-left text-sm wrap-anywhere text-foreground enabled:hover:bg-surface-hover aria-expanded:bg-secondary-surface aria-expanded:enabled:hover:bg-secondary-surface focus-visible:outline-2 focus-visible:outline-primary-hover disabled:opacity-60 xl:min-h-12";
