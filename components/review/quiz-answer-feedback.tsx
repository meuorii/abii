"use client";

import { quizFeedbackLayout, reviewSpacing } from "./review-layout";

import { AbiiMascot } from "@/components/abii/abii-mascot";
import { ChevronDown, CircleCheck, CircleX } from "lucide-react";

type QuizAnswerFeedbackProps = {
  correct: boolean;
  answer: string | string[];
  answerText?: string;
  responseText?: string;
  answerLabel?: string;
  longAnswer?: boolean;
  expanded?: boolean;
  onToggleExpanded?: () => void;
};

// The mascot keeps the footprint of the artwork it replaced.
const mascotAspect = { correct: 918 / 1306, wrong: 904 / 1300 } as const;

export function QuizAnswerFeedback({ correct, answer, answerText = "", responseText, answerLabel, longAnswer = false, expanded = false, onToggleExpanded }: QuizAnswerFeedbackProps) {
  const mood = correct ? "correct" : "wrong";
  const tone = correct ? "text-success-text" : "text-error-text";
  const answerItems = Array.isArray(answer) ? answer : undefined;
  const preview = answerText.length > 140 ? `${answerText.slice(0, 137).trimEnd()}...` : answerText;
  const items = answerItems ?? [];
  const previewItems = longAnswer && !expanded ? items.slice(0, answerText.length > 140 ? 1 : 3) : items;
  const feedbackLabel = items.length > 1 ? "Correct answers" : "Correct answer";
  const compactAnswer = items.length > 0 || longAnswer || answerText.length > 40 || /[\r\n]/.test(answerText);

  return (
    <section role="status" aria-live="polite" aria-atomic="true" className={`quiz-answer-feedback ${quizFeedbackLayout} ${reviewSpacing.heading} overflow-hidden ${correct ? "bg-success-bg" : "bg-error-bg"}`}>
      <div key={mood} aria-hidden="true" className="quiz-answer-feedback-enter flex min-w-0 items-end justify-center [--mascot-height:132px] md:[--mascot-height:178px]">
        <div className="relative max-w-full" style={{ aspectRatio: mascotAspect[mood], width: `calc(var(--mascot-height) * ${mascotAspect[mood]})` }}>
          <AbiiMascot mood={mood} label="" viewBox="130 30 1000 910" className="absolute bottom-0 left-1/2 aspect-[100/91] h-full w-auto max-w-none -translate-x-1/2 overflow-visible [clip-path:inset(-50%_-50%_0_-50%)]" />
        </div>
      </div>

      <div key="graded-copy" className={`quiz-answer-feedback-enter min-w-0 self-center ${reviewSpacing.panel}`}>
        <p className={`flex items-center gap-1.5 text-[13px] font-semibold md:text-[15px] ${tone}`}>{correct ? <CircleCheck className="size-4 shrink-0" aria-hidden="true" /> : <CircleX className="size-4 shrink-0" aria-hidden="true" />}{correct ? "Correct!" : "Not quite!"}</p>
        <div className="mt-4 space-y-2">
          <p className="text-xs font-medium text-muted">{answerLabel ?? feedbackLabel}</p>
          <p className={`whitespace-pre-wrap break-words ${tone} ${compactAnswer ? "text-[15px] font-medium leading-6 md:text-base" : "text-2xl font-bold leading-tight md:text-[30px]"}`}>
            {items.length
              ? previewItems.map((item, i) => `${i + 1}. ${!expanded && answerText.length > 140 && item.length > 100 ? `${item.slice(0, 97).trimEnd()}...` : item}`).join(", ")
              : expanded || !longAnswer ? answer : preview}
            {items.length > previewItems.length && `, and ${items.length - previewItems.length} more`}
          </p>
        </div>
        <div className="mt-4 space-y-2 break-words text-[13px] leading-5 text-muted md:text-sm">
          {responseText && <p>{responseText}</p>}
          <p>{correct ? "Great job! Keep up the good work." : "Keep practicing. You've got this!"}</p>
        </div>
        {longAnswer && <button type="button" onClick={onToggleExpanded} aria-expanded={expanded} className={`mt-1 inline-flex min-h-11 items-center gap-1 text-xs font-semibold underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${correct ? "text-success-text focus-visible:ring-success" : "text-error-text focus-visible:ring-error"}`}>{expanded ? "Show less" : "Show full answer"}<ChevronDown className={`size-3.5 motion-safe:transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" /></button>}
      </div>
    </section>
  );
}
