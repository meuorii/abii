"use client";

import type { ExplanationMode } from "@/lib/subjects/learning-support";
import { controlClass } from "./workspace-layout";

export function ExplanationTiming({ value, change, disabled }: {
  value?: ExplanationMode;
  change: (value: ExplanationMode) => void;
  disabled?: boolean;
}) {
  return <label className="block text-sm font-semibold">
    Show Explanation
    <select className={controlClass + " mt-1 block min-h-11 w-full"} value={value ?? "after-answer"}
      disabled={disabled} onChange={event => change(event.target.value === "guided" ? "guided" : "after-answer")}>
      <option value="guided">Before answering · Concept guidance</option>
      <option value="after-answer">After grading · Answer rationale</option>
    </select>
    <span className="mt-1 block font-normal text-muted">Use after grading if the explanation includes the answer or solution.</span>
  </label>;
}
