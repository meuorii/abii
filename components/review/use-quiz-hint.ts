"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HintBalance } from "@/lib/quiz/hint-policy";
import type { PublicQuestion } from "@/lib/quiz/types";

export function useQuizHint(sessionId: string, question: PublicQuestion | undefined, active: boolean) {
  const url = "/api/quiz/" + sessionId + "/hint";
  const [balance, setBalance] = useState<HintBalance>();
  const [opened, setOpened] = useState<{ index: number; text: string }>();
  const [pending, setPending] = useState<number>();
  const [failure, setFailure] = useState<{ index: number; message: string; uncertain?: boolean }>();
  const [offline, setOffline] = useState(false);
  const inFlight = useRef(false);
  const sequence = useRef(0);

  const invalidate = useCallback(() => { sequence.current += 1; }, []);
  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    const request = ++sequence.current;
    try {
      const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10000) });
      const data = await response.json();
      if (!response.ok || !data.balance) throw new Error();
      if (sequence.current === request) {
        setBalance(data.balance);
        if (data.hint) setOpened({ index: data.index, text: data.hint });
        setOffline(false);
      }
    } catch {
      if (sequence.current === request) setOffline(true);
    }
  }, [url]);

  useEffect(() => {
    if (!active) return;
    void refresh();
    const visible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", visible);
    return () => {
      invalidate();
      document.removeEventListener("visibilitychange", visible);
    };
  }, [active, refresh, invalidate]);

  useEffect(() => {
    if (!active || !balance || offline) return;
    const delay = Date.parse(balance.resetAt) - Date.parse(balance.serverTime);
    const timer = window.setTimeout(refresh, Math.max(1000, delay + 250));
    return () => window.clearTimeout(timer);
  }, [active, balance, offline, refresh]);

  const hint = opened && opened.index === question?.index ? opened.text : question?.hint;
  async function reveal() {
    if (!question || !active || inFlight.current) return;
    const index = question.index;
    inFlight.current = true;
    const request = ++sequence.current;
    setPending(index);
    setFailure(undefined);
    try {
      const response = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionIndex: index }), signal: AbortSignal.timeout(12000),
      });
      const data = await response.json();
      if (request !== sequence.current) return;
      if (data.balance) {
        setBalance(data.balance);
        setOffline(false);
      }
      if (!response.ok || !data.hint) {
        setFailure({ index, message: data.error || "Hint unavailable. Try again." });
        return;
      }
      setOpened({ index, text: data.hint });
      return index;
    } catch {
      if (request === sequence.current) setFailure({ index, uncertain: true, message: "Couldn’t confirm the reveal. Retry to recover it without an extra charge." });
    } finally {
      inFlight.current = false;
      setPending(undefined);
    }
  }

  return { hint, balance, offline, refresh, reveal, isRevealing: () => inFlight.current, pending: pending !== undefined,
    uncertain: failure?.index === question?.index && failure?.uncertain,
    error: !hint && failure?.index === question?.index ? failure?.message : undefined };
}
