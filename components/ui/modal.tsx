"use client";

import Image from "next/image";
import { AbiiMascot } from "@/components/abii/abii-mascot";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ScrollRootProvider, useScrollRoot } from "@/components/motion/scroll-root-context";
import { StaggerItem } from "@/components/motion/scroll-reveal";

export type ModalAction = "create" | "view" | "update" | "delete" | "confirmation" | "information" | "logout";
const mascot: Record<ModalAction, string> = { create: "/mascot/modal/create.png", view: "/mascot/modal/read.png", update: "/mascot/modal/update.png", delete: "/mascot/modal/delete.png", confirmation: "/mascot/modal/delete.png", information: "/mascot/modal/read.png", logout: "/mascot/modal/delete.png" };

type ScrollLockState = { count: number; overflow: string; overscrollBehavior: string; scrollTop: number };
const scrollLocks = new WeakMap<HTMLElement, ScrollLockState>();

function lockScroll(target: HTMLElement) {
  let state = scrollLocks.get(target);
  if (!state) {
    state = { count: 0, overflow: target.style.overflow, overscrollBehavior: target.style.overscrollBehavior, scrollTop: target.scrollTop };
    scrollLocks.set(target, state);
  }
  state.count += 1;
  target.style.overflow = "hidden";
  target.style.overscrollBehavior = "contain";

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const current = scrollLocks.get(target);
    if (!current) return;
    current.count -= 1;
    if (current.count > 0) return;
    target.style.overflow = current.overflow;
    target.style.overscrollBehavior = current.overscrollBehavior;
    if (target !== document.body && target.scrollTop !== current.scrollTop) target.scrollTop = current.scrollTop;
    scrollLocks.delete(target);
  };
}

export function Modal({ open, onClose, action, title, description, children, footer, busy = false, size = "md", mascotSrc, alert = false, headerLayout = "default", presentation = "default", eyebrow, accent, learner = false }: {
  open: boolean; onClose: () => void; action: ModalAction; title: string; description?: string; children: ReactNode; footer?: ReactNode; busy?: boolean; size?: "sm" | "md" | "wide" | "lg"; mascotSrc?: string; alert?: boolean; headerLayout?: "default" | "badge-details" | "badge-collection" | "settings-detail"; presentation?: "default" | "editorial"; eyebrow?: string; accent?: string; learner?: boolean;
}) {
  const modalBodyRef = useRef<HTMLDivElement>(null);
  const badgeDetailsHeader = headerLayout === "badge-details";
  const editorial = presentation === "editorial";
  const spaciousEditorial = editorial && (headerLayout === "badge-collection" || headerLayout === "settings-detail");
  const accentText = accent ?? (title.includes(" ") ? title.slice(title.lastIndexOf(" ") + 1) : undefined);
  const accentStart = editorial && accentText ? title.lastIndexOf(accentText) : -1;
  const titleId = useId(); const descriptionId = useId(); const dialogRef = useRef<HTMLElement>(null); const previousFocus = useRef<HTMLElement | null>(null); const closeRef = useRef(onClose); const openRef = useRef(open); const busyRef = useRef(busy); const [mounted, setMounted] = useState(false); const [present, setPresent] = useState(open);
  const scrollRootRef = useScrollRoot();
  const [adminTheme, setAdminTheme] = useState(false);
  const [learnerTheme, setLearnerTheme] = useState(false);
  openRef.current = open;
  busyRef.current = busy;
  useEffect(() => setMounted(true), []);
  useEffect(() => { if (open) { setPresent(true); return; } const timeout = window.setTimeout(() => setPresent(false), 210); return () => window.clearTimeout(timeout); }, [open]);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useLayoutEffect(() => {
    if (!mounted || !present) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setAdminTheme(Boolean(previousFocus.current?.closest(".admin-shell")));
    setLearnerTheme(Boolean(learner || scrollRootRef || previousFocus.current?.closest(".learner-theme")));
    const releases = [lockScroll(document.body)];
    const scrollRoot = scrollRootRef?.current;
    if (scrollRoot && scrollRoot !== document.body) releases.push(lockScroll(scrollRoot));
    const dialog = dialogRef.current;
    const focusable = () => dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
    const focusFrame = requestAnimationFrame(() => (focusable()?.[0] ?? dialog)?.focus());
    function keys(event: KeyboardEvent) {
      if (event.key === "Escape" && openRef.current && !busyRef.current) { event.preventDefault(); closeRef.current(); }
      if (event.key === "Tab") { const items = focusable(); if (!items?.length) { event.preventDefault(); dialog?.focus(); return; } const first = items[0], last = items[items.length - 1]; if (!dialog?.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); } else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } }
    }
    document.addEventListener("keydown", keys);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", keys);
      for (const release of releases.reverse()) release();
      previousFocus.current?.focus({ preventScroll: true });
    };
  }, [mounted, present, scrollRootRef, learner]);
  if (!mounted || !present) return null;
  const modalContent = <div aria-hidden={!present} className={`abii-modal-overlay ${adminTheme ? "admin-modal-theme" : ""} ${learnerTheme ? "learner-modal-theme" : ""} fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto overscroll-contain bg-foreground/40 p-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-[3px] sm:p-5 ${open ? "" : "abii-modal-overlay-out"}`} onMouseDown={(e) => { if (open && e.target === e.currentTarget && !busyRef.current) closeRef.current(); }}>
    <section ref={dialogRef} tabIndex={-1} inert={!present} role={alert ? "alertdialog" : "dialog"} aria-modal={present ? "true" : undefined} aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} className={`abii-modal-panel relative my-auto flex max-h-[min(94dvh,900px)] w-full flex-col overflow-hidden ${spaciousEditorial ? "rounded-[20px] md:rounded-3xl" : learnerTheme ? "rounded-2xl" : "rounded-[24px]"} border border-border bg-surface shadow-[0_24px_80px_rgba(53,28,39,0.24)] ${open ? "" : "abii-modal-panel-out"} ${size === "sm" ? "max-w-[480px]" : size === "lg" ? "max-w-[680px]" : size === "wide" ? "max-w-[640px]" : "max-w-[570px]"}`}>
      <header className={spaciousEditorial ? "relative flex shrink-0 items-center overflow-hidden bg-secondary-surface p-5 md:p-6 xl:p-8" : editorial ? "relative flex min-h-[144px] shrink-0 items-center overflow-hidden bg-secondary-surface px-5 py-5 sm:min-h-[180px] sm:px-6 sm:py-6" : "relative min-h-[144px] shrink-0 overflow-hidden bg-secondary-surface px-6 pb-5 pt-7 sm:min-h-[168px] sm:px-7 sm:pt-7"}>
        <div className={`relative z-10 ${editorial ? "max-w-[61%]" : badgeDetailsHeader ? "max-w-[64%] sm:max-w-[62%]" : "max-w-[68%] sm:max-w-[62%]"}`}>{editorial && eyebrow && <p className={spaciousEditorial ? "mb-2 text-xs font-medium text-foreground" : "mb-2 text-xs font-medium text-primary"}>{eyebrow}</p>}<h2 id={titleId} className={spaciousEditorial ? "text-2xl leading-[1.15] font-semibold tracking-[-.02em] wrap-anywhere text-foreground md:text-[28px] xl:text-[32px]" : editorial ? "break-words text-[22px] font-bold leading-[1.15] tracking-[-.03em] text-foreground sm:text-[26px]" : "break-words text-[23px] font-bold leading-[1.1] tracking-[-.035em] text-foreground sm:text-[25px]"}>{accentStart >= 0 ? <>{title.slice(0, accentStart)}<span className="text-primary">{title.slice(accentStart, accentStart + accentText!.length)}</span>{title.slice(accentStart + accentText!.length)}</> : title}</h2>{description && <p id={descriptionId} className={spaciousEditorial ? "mt-2 max-w-[310px] text-sm leading-normal wrap-anywhere text-muted xl:text-[15px]" : editorial ? "mt-2 max-w-[310px] break-words text-[13px] leading-[1.5] text-muted sm:text-sm" : "mt-2 max-w-[310px] break-words text-[13px] leading-[1.45] text-muted"}>{description}</p>}</div>
        <div className={spaciousEditorial ? "pointer-events-none absolute bottom-0 right-2 h-[90%] w-[34%] sm:right-4 sm:w-[38%]" : editorial ? "pointer-events-none absolute bottom-0 right-2 h-[125px] w-[34%] sm:right-4 sm:h-[170px] sm:w-[38%]" : `pointer-events-none absolute -bottom-1 right-0 sm:right-5 ${badgeDetailsHeader ? "h-[120px] w-[30%] sm:h-[168px] sm:w-[42%]" : "h-[132px] w-[34%] sm:h-[168px] sm:w-[42%]"}`}>{learnerTheme && !adminTheme && !mascotSrc ? <AbiiMascot mood={`modal-${action}`} label="" settle viewBox="130 20 1000 980" preserveAspectRatio="xMidYMax meet" className="h-full w-full" /> : <Image src={mascotSrc ?? mascot[action]} alt="" fill sizes="(max-width: 640px) 34vw, 240px" className="object-contain object-bottom" priority />}</div>
        <button type="button" aria-label="Close dialog" disabled={busy} onClick={onClose} className={editorial ? "absolute right-2 top-2 z-20 flex h-11 w-11 items-center justify-center text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-50" : "absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-xl leading-none text-foreground shadow-sm transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:opacity-50"}><X aria-hidden="true" className={editorial ? "h-5 w-5" : "h-4 w-4"} /></button>
      </header>
      <ScrollRootProvider rootRef={modalBodyRef}>
        <div ref={modalBodyRef} className={`abii-modal-content min-h-0 overflow-y-auto ${spaciousEditorial ? "xl:p-8" : ""} ${editorial ? "grid grid-cols-4 content-start gap-4 p-5 sm:grid-cols-12 sm:p-6 [&>*]:col-span-full [&>*]:min-w-0" : learnerTheme ? "grid grid-cols-4 content-start gap-3 p-4 sm:grid-cols-12 sm:gap-4 sm:p-6 [&>*]:col-span-full [&>*]:min-w-0" : "px-5 py-5 sm:px-7 sm:py-5"}`}>
          {learnerTheme
            ? (Array.isArray(children) ? children : [children]).map((child, index) => <StaggerItem key={index} index={index}>{child}</StaggerItem>)
            : children}
        </div>
      </ScrollRootProvider>
      {footer && <footer className={`grid shrink-0 grid-cols-2 gap-3 border-t border-border ${spaciousEditorial ? "xl:px-8" : ""} ${editorial ? "px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-5" : "px-5 pb-[max(18px,env(safe-area-inset-bottom))] pt-3 sm:px-7"} [&>button]:inline-flex [&>button]:min-w-0 [&>button]:items-center [&>button]:justify-center [&>button]:gap-2 [&>button]:text-center [&>button]:min-h-11 [&>button]:rounded-xl [&>button]:px-4 [&>button]:text-sm [&>button]:font-semibold [&>button]:transition [&>button]:focus-visible:outline-none [&>button]:focus-visible:ring-2 [&>button]:focus-visible:ring-primary-hover ${learnerTheme ? "has-[>button:only-child]:grid-cols-1 max-[359px]:grid-cols-1 [&>button:disabled]:bg-border [&>button:disabled]:text-muted [&>button:disabled]:border-border" : ""}`}>{footer}</footer>}
    </section>
  </div>;
  return createPortal(modalContent, document.body);
}

export const modalCancelClass = "learner-modal-cancel border border-border bg-surface text-foreground hover:bg-surface-hover disabled:opacity-50 [.learner-modal-theme_&]:text-primary";
export const modalPrimaryClass = "learner-modal-primary bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active disabled:cursor-wait disabled:opacity-60 disabled:bg-border disabled:text-muted";
export const modalDangerClass = "learner-destructive-action border border-error/30 bg-error-bg text-error-text hover:bg-error/15 disabled:cursor-wait disabled:opacity-60 [.learner-modal-theme_&]:border-primary [.learner-modal-theme_&]:bg-primary [.learner-modal-theme_&]:text-primary-foreground [.learner-modal-theme_&]:hover:bg-primary-hover [.learner-modal-theme_&]:active:bg-primary-active [.learner-modal-theme_&]:disabled:border-border [.learner-modal-theme_&]:disabled:bg-border [.learner-modal-theme_&]:disabled:text-muted";
