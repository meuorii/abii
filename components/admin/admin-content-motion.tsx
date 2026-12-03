"use client";

import type { ReactNode } from "react";
import { PageEntry } from "@/components/motion/page-entry";
import { PageTransition } from "@/components/motion/page-transition";

export function AdminContentMotion({ children, className = "", routeEntry = true }: { children: ReactNode; className?: string; routeEntry?: boolean }) {
  return <PageTransition>{routeEntry
    ? <PageEntry distance={0} data-admin-content-entry="true" className={className}>{children}</PageEntry>
    : <div data-admin-content-entry="true" className={className}>{children}</div>}
  </PageTransition>;
}
