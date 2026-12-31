"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { LandingBrand } from "./landing-brand";
import { homepageFooterGridClassName } from "./home-layout";
import { PageEntry } from "@/components/motion/page-entry";

const desktopLink = "relative inline-flex min-h-11 items-center px-3.5 text-sm font-semibold text-foreground transition-colors duration-150 ease-out hover:text-primary-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary";
const drawerLink = "relative flex min-h-12 items-center rounded-xl px-4 text-[1rem] font-semibold text-foreground transition-colors duration-150 ease-out hover:text-primary-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary";
const loginLink = "min-h-11 items-center rounded-full bg-transparent px-3.5 text-sm font-semibold transition-colors duration-150 ease-out hover:bg-surface-hover hover:text-primary-hover active:bg-secondary-surface active:text-primary-active focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary";
const button = "inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 py-2.5 text-center text-sm font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-out hover:-translate-y-px hover:bg-primary-hover active:bg-primary-active active:scale-[.97] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary motion-reduce:transform-none";
const activeUnderline = "text-foreground after:absolute after:inset-x-3.5 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary";

const navigation = [
  { href: "/", label: "Home" },
  { href: "/features", label: "Features" },
  { href: "/blogs", label: "Blogs" },
  { href: "/support", label: "Support" },
] as const;

export function LandingNav({ homepage = false }: { homepage?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [present, setPresent] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [portalReady, setPortalReady] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const restoreFocusRef = useRef(true);

  const closeDrawer = (restoreFocus = true) => {
    restoreFocusRef.current = restoreFocus;
    setOpen(false);
  };

  const openDrawer = () => {
    restoreFocusRef.current = true;
    setPresent(true);
    requestAnimationFrame(() => setOpen(true));
  };

  useEffect(() => {
    setPortalReady(true);
    const updateScrollState = () => setScrolled((current) => {
      const next = window.scrollY > 12;
      return current === next ? current : next;
    });
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  useEffect(() => {
    closeDrawer(false);
    // Deliberately react to path changes so a drawer cannot remain open after navigation.
  }, [pathname]);

  useEffect(() => {
    if (open) {
      setPresent(true);
      return;
    }
    if (!present) return;
    const timer = window.setTimeout(() => setPresent(false), 240);
    return () => window.clearTimeout(timer);
  }, [open, present]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1280px)");
    const closeAtDesktop = () => {
      if (desktop.matches) closeDrawer(false);
    };
    desktop.addEventListener("change", closeAtDesktop);
    return () => desktop.removeEventListener("change", closeAtDesktop);
  }, []);

  useEffect(() => {
    if (!open) return;
    const body = document.body;
    const triggerNode = triggerRef.current;
    const previousOverflow = body.style.overflow;
    const hiddenRegions = [...document.querySelectorAll<HTMLElement>("main, footer")].map((region) => ({
      region,
      previous: region.getAttribute("aria-hidden"),
    }));
    body.style.overflow = "hidden";
    hiddenRegions.forEach(({ region }) => region.setAttribute("aria-hidden", "true"));
    requestAnimationFrame(() => closeRef.current?.focus());

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      body.style.overflow = previousOverflow;
      hiddenRegions.forEach(({ region, previous }) => {
        if (previous === null) region.removeAttribute("aria-hidden");
        else region.setAttribute("aria-hidden", previous);
      });
      if (restoreFocusRef.current) requestAnimationFrame(() => triggerNode?.focus());
    };
  }, [open]);

  const activeClass = (href: string, variant: "desktop" | "drawer") => {
    const isActive = pathname === href;
    if (variant === "desktop") return `${desktopLink} ${isActive ? activeUnderline : ""}`;
    return `${drawerLink} ${isActive ? `text-foreground after:absolute after:inset-x-4 after:bottom-1 after:h-0.5 after:rounded-full after:bg-primary` : ""}`;
  };

  const headerClassName = homepage
    ? "pointer-events-none fixed inset-x-0 top-0 z-[60] pt-[env(safe-area-inset-top)]"
    : `fixed inset-x-0 top-0 z-[60] pt-[env(safe-area-inset-top)] transition-colors duration-300 ease-out after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-transparent after:transition-colors after:duration-300 ${scrolled ? "bg-background after:bg-border" : "bg-transparent"}`;
  // Homepage style: bare over the hero, a pill once the page scrolls. The pill is exactly as wide as
  // the page text, and its inner padding eases in so the brand lines up with the headline at the top.
  const navigationRowClassName = homepage
    ? `pointer-events-auto grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-full border transition-[margin,padding,background-color,border-color,box-shadow,min-height] duration-300 ease-out motion-reduce:transition-none xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] ${scrolled ? "mt-2 min-h-16 border-border bg-background/90 px-3 py-2 shadow-sm backdrop-blur-md md:mt-3 md:min-h-[68px] md:px-4 xl:mt-4 xl:px-6 xl:py-3" : "mt-[10px] min-h-[72px] border-transparent bg-transparent px-0 py-2 md:mt-4 md:min-h-[80px] xl:mt-5 xl:py-3"}`
    : `mx-auto grid w-[min(1120px,calc(100%-2.5rem))] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 transition-[min-height] duration-300 ease-out sm:w-[min(1120px,calc(100%-3rem))] xl:grid-cols-[auto_minmax(0,1fr)_auto] ${scrolled ? "min-h-16 md:min-h-[68px]" : "min-h-[72px] md:min-h-[88px]"}`;

  const drawer = present && portalReady ? createPortal(
    <div className={`fixed inset-0 z-[90] xl:hidden ${open ? "pointer-events-auto" : "pointer-events-none"}`} aria-hidden={!open}>
      <button type="button" tabIndex={open ? 0 : -1} aria-label="Close navigation menu" className={`absolute inset-0 bg-foreground/20 transition-opacity duration-200 ease-out motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`} onClick={() => closeDrawer()} />
      <aside ref={drawerRef} id="landing-mobile-menu" role="dialog" aria-modal="true" aria-label="Site navigation" inert={!open} className={`absolute inset-y-0 right-0 flex w-[min(86vw,22.5rem)] flex-col overflow-y-auto rounded-l-[1.75rem] border-l border-border/80 bg-background px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] shadow-[-16px_0_45px_rgb(47_41_48_/_14%)] transition-transform duration-250 ease-out motion-reduce:transition-none ${open ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <LandingBrand size="compact" />
          <button ref={closeRef} type="button" className="grid size-11 place-items-center rounded-xl border border-border bg-background text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary" aria-label="Close navigation menu" onClick={() => closeDrawer()}><X aria-hidden="true" /></button>
        </div>
        <nav className="mt-6 grid gap-1" aria-label="Mobile navigation">
          {navigation.map((item) => <Link key={item.href} href={item.href} className={activeClass(item.href, "drawer")} aria-current={pathname === item.href ? "page" : undefined} onClick={() => closeDrawer(false)}>{item.label}</Link>)}
        </nav>
        <div className="mt-auto border-t border-border pt-5">
          <Link href="/login" aria-label="Open Workspace: Sign in to Abii" className={`${drawerLink} mb-2`} onClick={() => closeDrawer(false)}>Open Workspace</Link>
          <Link href="/register" aria-label="Study with Abii: Create an account" className={`${button} w-full`} onClick={() => closeDrawer(false)}>Study with Abii</Link>
          <p className="mt-5 max-w-[22ch] text-sm leading-relaxed text-muted">Learn a little. Remember a lot.</p>
        </div>
      </aside>
    </div>,
    document.body,
  ) : null;

  return <>
    <header className={headerClassName}>
      <div className={homepage ? homepageFooterGridClassName : undefined}>
      <PageEntry distance={-14} duration={0.62} className={navigationRowClassName}>
        <LandingBrand size="compact" />
        <nav className="hidden items-center justify-center gap-1 xl:flex" aria-label="Main navigation">
          {navigation.map((item) => <Link key={item.href} href={item.href} className={activeClass(item.href, "desktop")} aria-current={pathname === item.href ? "page" : undefined}>{item.label}</Link>)}
        </nav>
        <div className="flex items-center justify-end gap-2 xl:gap-1">
          <Link href="/login" aria-label="Open Workspace: Sign in to Abii" className={`${loginLink} hidden xl:inline-flex ${homepage ? "text-foreground" : "text-primary"}`}>Open Workspace</Link>
          <Link href="/register" aria-label="Study with Abii: Create an account" className={`${button} max-md:hidden`}>Study with Abii</Link>
          <button ref={triggerRef} type="button" className="grid size-11 place-items-center rounded-xl border border-border/70 bg-background/80 text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary xl:hidden" aria-label="Open navigation menu" aria-expanded={open} aria-controls="landing-mobile-menu" onClick={openDrawer}><Menu aria-hidden="true" /></button>
        </div>
      </PageEntry>
      </div>
    </header>
    {drawer}
  </>;
}
