"use client";

import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { m } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  WorkspaceBrandMark, WorkspaceSidebarFooter, workspaceBrandSubtitle, workspaceHeader,
  workspaceAccountButton, workspaceAvatar, workspaceAccountName, workspaceChevron, workspaceAccountPanel,
} from "@/components/ui/workspace-chrome";
import { AdminNavigation } from "./admin-navigation";
import { useToast } from "@/components/ui/toast-provider";
import { consumeAdminRedirectNotice, storeAdminRedirectNotice } from "@/components/admin/admin-redirect-notice";
import { ScrollRootProvider } from "@/components/motion/scroll-root-context";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-hover";
function announceSession(signal: "refresh" | "invalidate") {
  window.dispatchEvent(new CustomEvent("admin-session-sync", { detail: signal }));
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel("abii-admin-session");
  channel.postMessage(signal);
  channel.close();
}

export function AdminShell({ name, children }: { name: string; children: ReactNode }) {
  const { toast } = useToast();
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const workspace = useRef<HTMLElement>(null);
  const openDrawer = useRef<HTMLButtonElement>(null);
  const account = useRef<HTMLDivElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const signOutButton = useRef<HTMLButtonElement>(null);
  const signOutLock = useRef(false);
  const lastActivityRequestAt = useRef(0);
  const activityExpired = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sessionChecking, setSessionChecking] = useState(false);
  const [error, setError] = useState("");
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase() || "A";

  useEffect(() => {
    const notice = consumeAdminRedirectNotice();
    if (notice) toast(notice);
  }, [toast]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => { if (desktop.matches) drawer.current?.close(); };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) window.location.reload(); };
    desktop.addEventListener("change", closeOnDesktop);
    window.addEventListener("pageshow", restore);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      window.removeEventListener("pageshow", restore);
    };
  }, []);

  useEffect(() => {
    const check = (event: Event) => setSessionChecking((event as CustomEvent<boolean>).detail === true);
    window.addEventListener("admin-session-check", check);
    return () => window.removeEventListener("admin-session-check", check);
  }, []);

  useEffect(() => {
    const recordActivity = (event?: Event) => {
      // Let the destination document record a link navigation instead of posting twice.
      if (event?.target instanceof Element && event.target.closest("a[href]")) return;
      if (activityExpired.current || document.visibilityState !== "visible" || Date.now() - lastActivityRequestAt.current < 120_000) return;
      lastActivityRequestAt.current = Date.now();
      void fetch("/api/auth/admin-activity", { method: "POST", cache: "no-store", credentials: "same-origin" })
        .then(response => {
          if (response.status === 401) {
            activityExpired.current = true;
            announceSession("invalidate");
            const next = `${window.location.pathname}${window.location.search}`;
            window.location.replace(`/login?sessionExpired=1&next=${encodeURIComponent(next)}`);
          } else if (response.ok) {
            void response.json().then(value => { if (value.updated === true) announceSession("refresh"); })
              .catch(() => { lastActivityRequestAt.current = 0; });
          } else {
            lastActivityRequestAt.current = 0;
          }
        }).catch(() => { lastActivityRequestAt.current = 0; });
    };
    document.addEventListener("pointerdown", recordActivity, { passive: true });
    document.addEventListener("keydown", recordActivity);
    window.addEventListener("focus", recordActivity);
    recordActivity();
    return () => {
      document.removeEventListener("pointerdown", recordActivity);
      document.removeEventListener("keydown", recordActivity);
      window.removeEventListener("focus", recordActivity);
    };
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    signOutButton.current?.focus();
    function dismiss(event: PointerEvent) {
      if (!account.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [menuOpen]);

  async function signOut() {
    if (signOutLock.current) return;
    signOutLock.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
      if (!response.ok) throw new Error();
      announceSession("invalidate");
      storeAdminRedirectNotice({ kind: "success", destination: "login", title: "Signed out", message: "Your administrator session has ended." });
      window.location.replace("/login");
    } catch {
      setError("Sign-out could not be confirmed. Try again.");
      toast({ kind: "error", title: "Sign-out could not be confirmed", message: "Try again." });
      signOutLock.current = false;
      setBusy(false);
      signOutButton.current?.focus();
    }
  }

  return (
    <>
    <ScrollRootProvider rootRef={workspace}><div inert={sessionChecking} className="admin-shell h-dvh overflow-hidden text-foreground sm:p-3 lg:p-4">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-40 focus:rounded-lg focus:bg-white focus:p-3">Skip to main content</a>
      <div className="admin-shell__frame mx-auto flex h-full max-w-[1600px] overflow-hidden sm:rounded-[20px] sm:border sm:shadow-[0_10px_40px_rgba(48,38,43,0.07)]">
        <aside className="admin-shell__sidebar hidden w-[220px] shrink-0 flex-col overflow-y-auto border-r lg:flex">
          <div className="grid shrink-0 justify-items-start gap-1 px-5 py-7">
            <WorkspaceBrandMark />
            <p className={`min-h-8 admin-brand-subtitle ${workspaceBrandSubtitle}`}>Administration</p>
          </div>
          <AdminNavigation pathname={pathname} />
          <WorkspaceSidebarFooter className="shrink-0 admin-sidebar-footer" />
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className={`${workspaceHeader} admin-shell__header`}>
            <div className="flex min-w-0 items-center gap-2 lg:hidden">
              <button ref={openDrawer} type="button" aria-label="Open admin navigation" aria-expanded={drawerOpen} aria-controls="admin-drawer"
                className={`grid size-11 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-pink-soft ${focusRing}`}
                onClick={() => { drawer.current?.showModal(); setDrawerOpen(true); }}>
                <Menu size={21} aria-hidden="true" />
              </button>
              <WorkspaceBrandMark />
            </div>

            <div ref={account} className="relative min-w-0" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false); }}
              onKeyDown={event => { if (event.key === "Escape" && menuOpen) { event.stopPropagation(); setMenuOpen(false); accountButton.current?.focus(); } }}>
              <button ref={accountButton} type="button" aria-label="Account menu" aria-expanded={menuOpen} aria-controls="admin-account"
                onClick={() => setMenuOpen(open => !open)} className={`${workspaceAccountButton} admin-account-trigger max-sm:min-h-11`}>
                <span aria-hidden="true" className={`${workspaceAvatar} admin-account-avatar`}>{initial}</span>
                <span className={`${workspaceAccountName} admin-account-name`}>{name}</span>
                <ChevronDown aria-hidden="true" className={`${workspaceChevron} admin-account-chevron`} />
              </button>
              <m.div id="admin-account" initial={false} animate={{ opacity: menuOpen ? 1 : 0, y: 0 }} transition={{ duration: 0.16, ease: "easeOut" }} aria-hidden={!menuOpen} inert={!menuOpen} className={`${workspaceAccountPanel} admin-account-panel ${menuOpen ? "" : "pointer-events-none"}`}>
                <div className="border-b border-[#E8DDE1] px-3 py-2">
                  <p className="break-words text-sm font-semibold">{name}</p><p className="text-xs text-muted">Administrator</p>
                </div>
                <Button ref={signOutButton} variant="ghost" className="mt-1 w-full justify-start" aria-disabled={busy} onClick={() => void signOut()}>
                  <LogOut size={16} aria-hidden="true" /> {busy ? "Signing out…" : "Sign out"}
                </Button>
                <a href={`/login?adminReauth=1&next=${encodeURIComponent(pathname)}`} className="mt-1 block rounded-lg px-3 py-2 text-sm font-medium hover:bg-pink-soft">Reauthenticate</a>
                {error && <p role="alert" className="px-3 py-2 text-sm text-error-text">{error}</p>}
              </m.div>
            </div>
          </header>

          <main ref={workspace} id="admin-main" tabIndex={-1} data-authenticated-motion data-admin-scroll-root="true" className="admin-shell__workspace min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain outline-offset-[-2px]">
            <div className="mx-auto w-full max-w-[1536px] px-4 py-4 sm:px-6 sm:py-6 lg:pt-5 lg:pb-8">{children}</div>
          </main>
        </div>
      </div>

      <dialog ref={drawer} id="admin-drawer" aria-labelledby="admin-drawer-title"
        onClose={() => { setDrawerOpen(false); if (openDrawer.current?.offsetWidth) openDrawer.current.focus(); }}
        onClick={event => { if (event.target === event.currentTarget) drawer.current?.close(); }}
        className="admin-shell__drawer fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-[#30262B]/40">
        <div className="admin-shell__sidebar h-full w-[min(290px,88vw)] overflow-y-auto overscroll-contain border-r pb-4 shadow-xl">
          <div className="flex items-center justify-between gap-2 px-4 py-4">
            <WorkspaceBrandMark />
            <button type="button" aria-label="Close admin navigation" onClick={() => drawer.current?.close()}
              className={`grid size-11 place-items-center rounded-lg hover:bg-[#FFF1F5] ${focusRing}`}><X size={21} aria-hidden="true" /></button>
          </div>
          <h2 id="admin-drawer-title" className="px-5 pb-3 text-sm font-semibold">Administration</h2>
          <AdminNavigation pathname={pathname} onNavigate={() => drawer.current?.close()} />
        </div>
      </dialog>
    </div></ScrollRootProvider>
    {sessionChecking && <div role="status" aria-live="polite" className="fixed inset-0 z-[100] grid place-items-center bg-[#30262B]/20 p-4">
      <p className="rounded-xl border border-border bg-white px-5 py-4 text-sm font-semibold text-foreground shadow-sm">Confirming administrator session…</p>
    </div>}
    </>
  );
}
