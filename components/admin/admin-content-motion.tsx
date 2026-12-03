"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { PageEntry } from "@/components/motion/page-entry";
import { PageTransition } from "@/components/motion/page-transition";
import { editorialAdminRevealSettings, RevealSettingsProvider } from "@/components/motion/scroll-reveal";

export function AdminContentMotion({ children, className = "", routeEntry = true, editorialV2 = false }: { children: ReactNode; className?: string; routeEntry?: boolean; editorialV2?: boolean }) {
  const scopeRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (editorialV2) scopeRef.current?.setAttribute("data-admin-motion-ready", "true");
  }, [editorialV2]);
  const content = routeEntry
    ? <PageEntry distance={0} data-admin-content-entry="true" className={className}>{children}</PageEntry>
    : <div ref={scopeRef} data-admin-content-entry="true" data-admin-motion-scope={editorialV2 || undefined} className={className}>{children}</div>;
  return <PageTransition>{editorialV2
    ? <RevealSettingsProvider settings={editorialAdminRevealSettings}>{content}</RevealSettingsProvider>
    : content}
  </PageTransition>;
}
