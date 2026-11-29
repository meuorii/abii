"use client";

import Image from "next/image";
import { ChevronDown, CircleCheck, CircleX } from "lucide-react";

type QuizAnswerFeedbackProps = {
  correct: boolean;
  answer: string | string[];
  answerText: string;
  responseText?: string;
  answerLabel?: string;
  longAnswer: boolean;
  expanded: boolean;
  onToggleExpanded: () => void;
};

export function QuizAnswerFeedback({ correct, answer, answerText, responseText, answerLabel, longAnswer, expanded, onToggleExpanded }: QuizAnswerFeedbackProps) {
  const Icon = correct ? CircleCheck : CircleX;
  const mascot = correct ? "/mascot/answer-feedback/correct.png" : "/mascot/answer-feedback/wrong.png";
  const heading = correct ? "Correct!" : "Not quite!";
  const encouragement = correct ? "Great job! You're on the right track!" : "Keep practicing! You'll get it next time.";
  const preview = answerText.length > 140 ? `${answerText.slice(0, 137).trimEnd()}...` : answerText;
  const items = Array.isArray(answer) ? answer : undefined;
  const previewItems = items ? (!expanded ? items.slice(0, answerText.length > 140 ? 1 : 3) : items) : [];

  return (
    <section
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`quiz-answer-feedback quiz-answer-feedback-enter relative mt-4 grid min-h-[138px] min-w-0 grid-cols-[40%_minmax(0,1fr)] items-stretch gap-1.5 overflow-hidden rounded-[13px] border px-3 py-3 after:absolute after:-right-9 after:-bottom-[76px] after:h-[145px] after:w-[230px] after:rounded-[50%_50%_0_0] after:content-[''] after:pointer-events-none md:min-h-[176px] md:grid-cols-[minmax(130px,30%)_minmax(0,1fr)] md:gap-4 md:px-5 md:py-4 ${correct ? "border-success bg-success-bg after:bg-success/5" : "border-error bg-error-bg after:bg-error/5"}`}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-[6px] ${correct ? "bg-success" : "bg-error"}`} />
      <div aria-hidden="true" className={`answer-feedback-mascot relative -mb-3 flex min-h-[112px] min-w-0 items-end justify-center md:-mb-4 md:min-h-[142px] ${correct ? "answer-feedback-mascot-correct" : "answer-feedback-mascot-incorrect"}`}>
        <Image
          src={mascot}
          alt=""
          width={1254}
          height={correct ? 1102 : 1151}
          sizes="(max-width: 767px) 40vw, (max-width: 1023px) 30vw, 210px"
          className={`answer-feedback-mascot-image relative h-auto max-w-full shrink-0 object-contain object-bottom max-md:max-w-none max-md:w-[124px] md:aspect-square md:w-full md:max-w-[190px] ${correct ? "max-[359px]:w-[108px]" : "max-md:w-[153px] max-[359px]:w-[133px]"}`}
        />
      </div>

      <div className="relative z-10 min-w-0 self-center py-1 pr-0.5 md:py-0 md:pr-2">
        <h3 className={`flex min-w-0 items-center gap-1.5 text-[16px] font-bold leading-tight tracking-[-0.025em] md:gap-2.5 md:text-[22px] lg:text-2xl ${correct ? "text-success-text" : "text-error-text"}`}>
          <Icon className="h-6 w-6 shrink-0 md:h-9 md:w-9" strokeWidth={2.3} aria-hidden="true" />
          <span>{heading}</span>
        </h3>

        <div className="mt-1.5 min-w-0 break-words text-[12px] leading-[1.45] text-foreground md:mt-2.5 md:text-sm lg:text-[15px]">
          <p className="break-words">
            {responseText ?? (correct ? "That's right! The correct answer is " : "Good try! The correct answer is ")}
            {!responseText && <>
            {items ? null : <strong className="font-bold">&apos;{expanded || !longAnswer ? answer : preview}&apos;</strong>}
            {items ? ":" : "."}
            </>}
          </p>
          {answerLabel && <p className="mt-1 break-words font-semibold">{answerLabel}:{!items && <> <strong className="font-bold">&apos;{expanded || !longAnswer ? answer : preview}&apos;</strong>.</>}</p>}
          {items && (
            <ul className="my-1.5 list-disc space-y-0.5 pl-5 marker:text-current">
              {previewItems.map((item, i) => <li key={`${i}-${item}`} className="break-words">{!expanded && answerText.length > 140 && item.length > 100 ? `${item.slice(0, 97).trimEnd()}...` : item}</li>)}
              {!expanded && items.length > previewItems.length && <li className="list-none text-xs font-medium">and {items.length - previewItems.length} more</li>}
            </ul>
          )}
          <p className="mt-0.5 md:mt-1">{encouragement}</p>
        </div>

        {longAnswer && (
          <button
            type="button"
            onClick={onToggleExpanded}
            aria-expanded={expanded}
            className={`mt-1.5 inline-flex min-h-8 items-center gap-1 rounded text-xs font-semibold underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${correct ? "text-success-text focus-visible:ring-success" : "text-error-text focus-visible:ring-error"}`}
          >
            {expanded ? "Show less" : "Show full answer"}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
