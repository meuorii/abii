"use client";

import type { ReactNode } from "react";
import { PageEntry } from "@/components/motion/page-entry";
import { PageTransition } from "@/components/motion/page-transition";
import { editorialAdminRevealSettings, RevealSettingsProvider } from "@/components/motion/scroll-reveal";

export function AdminContentMotion({ children, className = "", routeEntry = true, editorialV2 = false }: { children: ReactNode; className?: string; routeEntry?: boolean; editorialV2?: boolean }) {
  const content = routeEntry
    ? <PageEntry distance={0} data-admin-content-entry="true" className={className}>{children}</PageEntry>
    : <div data-admin-content-entry="true" className={className}>{children}</div>;
  return <PageTransition>{editorialV2
    ? <RevealSettingsProvider settings={editorialAdminRevealSettings}>{content}</RevealSettingsProvider>
    : content}
  </PageTransition>;
}
