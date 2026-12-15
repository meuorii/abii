"use client";

import { quizFeedbackLayout, reviewSpacing } from "./review-layout";

import Image from "next/image";
import { ChevronDown, CircleCheck, CircleX } from "lucide-react";
import type { QuizType } from "@/lib/quiz/types";

type QuizAnswerFeedbackProps = {
  autoSubmit?: boolean;
  type: QuizType;
  itemCount?: number;
  correct?: boolean;
  answer?: string | string[];
  answerText?: string;
  responseText?: string;
  answerLabel?: string;
  longAnswer?: boolean;
  expanded?: boolean;
  onToggleExpanded?: () => void;
};

function selectionHint(autoSubmit: boolean) {
  return autoSubmit ? "Select an option to check your answer automatically." : "Select an option, then check your answer.";
}

const guidance: Record<QuizType, (autoSubmit: boolean, count?: number) => [string, string]> = {
  "multiple-choice": autoSubmit => ["Choose the best answer.", selectionHint(autoSubmit)],
  identification: () => ["Recall the correct answer.", "Type your answer, then press Enter or Submit Answer."],
  "true-false": autoSubmit => ["Is the proposed answer correct?", autoSubmit ? "Choose True or False to check your answer automatically." : "Choose True or False, then check your answer."],
  "enumeration-multiple-choice": autoSubmit => ["Choose the complete correct list.", selectionHint(autoSubmit)],
  "enumeration-identification": (_, count) => [count ? `Recall all ${["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][count] ?? count} ${count === 1 ? "item" : "items"}.` : "Recall all the required items.", "Press Enter to move between fields. Press Enter in the final field to submit."],
};

const mascotWidth = 1122;
const mascotHeight = 1402;
// Alpha >= 16 isolates the visible character from the low-opacity fringe.
const mascots = {
  guidance: { src: "/mascot/answer-feedback/guidance.png", bounds: [92, 99, 971, 1402] },
  correct: { src: "/mascot/answer-feedback/correct.png", bounds: [80, 96, 998, 1402] },
  wrong: { src: "/mascot/answer-feedback/wrong.png", bounds: [102, 102, 1006, 1402] },
} as const;

export function QuizAnswerFeedback({ autoSubmit = true, type, itemCount, correct, answer, answerText = "", responseText, answerLabel, longAnswer = false, expanded = false, onToggleExpanded }: QuizAnswerFeedbackProps) {
  const isGuidance = correct === undefined;
  const { src, bounds: [left, top, right, bottom] } = mascots[isGuidance ? "guidance" : correct ? "correct" : "wrong"];
  const visibleWidth = right - left;
  const visibleHeight = bottom - top;
  const center = (left + right) / 2;
  const safeCanvasWidth = 2 * Math.max(center, mascotWidth - center);
  const tone = correct ? "text-success-text" : "text-error-text";
  const answerItems = Array.isArray(answer) ? answer : undefined;
  const preview = answerText.length > 140 ? `${answerText.slice(0, 137).trimEnd()}...` : answerText;
  const items = answerItems ?? [];
  const previewItems = longAnswer && !expanded ? items.slice(0, answerText.length > 140 ? 1 : 3) : items;
  const [instruction, support] = guidance[type](autoSubmit, itemCount);
  const feedbackLabel = items.length > 1 ? "Correct answers" : "Correct answer";
  const compactAnswer = items.length > 0 || longAnswer || answerText.length > 40 || /[\r\n]/.test(answerText);

  return (
    <section role={isGuidance ? undefined : "status"} aria-live={isGuidance ? undefined : "polite"} aria-atomic="true" className={`quiz-answer-feedback ${quizFeedbackLayout} ${reviewSpacing.heading} overflow-hidden ${isGuidance ? "bg-secondary-surface" : correct ? "bg-success-bg" : "bg-error-bg"}`}>
      <div key={src} aria-hidden="true" className="quiz-answer-feedback-enter flex min-w-0 items-end justify-center [--mascot-height:132px] md:[--mascot-height:178px]">
        <div className="relative" style={{
          aspectRatio: visibleWidth / visibleHeight,
          width: `calc(var(--mascot-height) * ${visibleWidth / visibleHeight})`,
          maxWidth: `${100 * visibleWidth / safeCanvasWidth}%`,
        }}>
          <Image src={src} alt="" width={mascotWidth} height={mascotHeight} sizes="160px" className="absolute h-auto max-w-none" style={{
            width: `${100 * mascotWidth / visibleWidth}%`,
            left: `${-100 * left / visibleWidth}%`,
            bottom: `${-100 * (mascotHeight - bottom) / visibleHeight}%`,
          }} />
        </div>
      </div>

      {isGuidance ? <div key="guidance-copy" className={`quiz-answer-feedback-enter min-w-0 self-center space-y-2 ${reviewSpacing.panel}`}>
        <p className="text-xs font-semibold text-muted md:text-sm">How to answer</p>
        <h3 className="break-words text-lg font-bold leading-tight tracking-[-0.02em] text-foreground md:text-2xl">{instruction}</h3>
        <p className="break-words text-[13px] leading-5 text-muted md:text-[15px] md:leading-6">{support}</p>
      </div> : <div key="graded-copy" className={`quiz-answer-feedback-enter min-w-0 self-center ${reviewSpacing.panel}`}>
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
      </div>}
    </section>
  );
}
