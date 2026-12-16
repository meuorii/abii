"use client";

import { createContext, useContext, type ReactNode } from "react";

export const LearnerRouteContext = createContext<string | null>(null);
const EntranceReadyContext = createContext(true);

export function EntranceReady({ ready, children }: { ready: boolean; children: ReactNode }) {
  const parentReady = useContext(EntranceReadyContext);
  return <EntranceReadyContext.Provider value={parentReady && ready}>{children}</EntranceReadyContext.Provider>;
}

export function useEntranceReady() {
  return useContext(EntranceReadyContext);
}
