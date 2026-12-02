"use client";

import type { ReactNode } from "react";
import { PageEntry } from "@/components/motion/page-entry";
import { PageTransition } from "@/components/motion/page-transition";

export function AdminContentMotion({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <PageTransition><PageEntry distance={0} data-admin-content-entry="true" className={className}>{children}</PageEntry></PageTransition>;
}
