"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { LearnerRouteContext } from "./learner-motion-context";

/**
 * Keeps a stable route-content boundary without animating the entire page.
 * Individual heroes and viewport reveals own their entrances, avoiding a
 * duplicate page fade and allowing below-the-fold content to wait for scroll.
 */
export function PageTransition({ children, learner = false }: { children: ReactNode; learner?: boolean }) {
  const pathname = usePathname();
  return <LearnerRouteContext.Provider value={learner ? pathname : null}>
    <div className="min-w-0">{children}</div>
  </LearnerRouteContext.Provider>;
}
