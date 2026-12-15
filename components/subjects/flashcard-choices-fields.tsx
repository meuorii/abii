"use client";

import { useId } from "react";
import { checkboxClassName } from "@/components/ui/checkbox";
import { QUIZ_TYPE_LABELS } from "@/lib/quiz/types";
import { CHOICE_LIMIT, REVIEW_TYPES, choiceTextKey, compatibleStandalone, positionDependent, validateChoices, type ChoiceConfig } from "@/lib/subjects/flashcard-choices";
import { controlClass } from "./workspace-layout";

export function FlashcardChoicesFields({ value, change, question, answer }: {
  value: ChoiceConfig;
  change: (patch: ChoiceConfig) => void;
  question: string;
  answer: string;
}) {
  const id = useId();
  const custom = value.choiceMode === "custom";
  const requested = value.supportedReviewTypes;
  const canAnswerAlone = compatibleStandalone(question, answer);
  const error = validateChoices({
    choiceMode: value.choiceMode, customDistractors: custom ? value.customDistractors : undefined,
    supportedReviewTypes: requested,
  }, { question, answer, flashcardType: "standard" }).error;
  return <fieldset className="min-w-0 space-y-4">
    <legend className="font-semibold">Multiple-choice options</legend>
    <p className="text-sm text-muted">Choose how answer options are provided during review.</p>
    <div className="grid gap-2 @[36rem]:grid-cols-2">
      {(["automatic", "custom"] as const).map(mode => <label key={mode} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl bg-background p-3">
        <input type="radio" name={id} checked={custom === (mode === "custom")} onChange={() => change({ choiceMode: mode })}
          className="mt-1 size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-primary-hover"
          data-editor-field={mode === "custom" ? "choices" : undefined} />
        <span className="min-w-0 text-sm font-semibold">{mode === "automatic" ? "Automatic Choices" : "Custom Choices"}
          <span className="block font-normal text-muted">{mode === "automatic" ? "Let Abii provide suitable answer options." : "Provide your own question-specific choices."}</span>
        </span>
      </label>)}
    </div>
    {custom && <div className="space-y-3">
      <p className="text-sm text-muted">Abii shuffles all four choices during review.</p>
      <p className="rounded-xl bg-background p-3 text-sm [overflow-wrap:anywhere]"><strong>Correct answer</strong> <span className="block whitespace-pre-wrap">{answer.trim() || "Enter an answer above."}</span></p>
      {[0, 1, 2].map(index => {
        const distractor = value.customDistractors?.[index] ?? "";
        const key = choiceTextKey(distractor);
        const duplicate = key && (key === choiceTextKey(answer) ||
          value.customDistractors?.some((candidate, slot) => slot !== index && choiceTextKey(candidate) === key));
        const issue = !key ? "Enter a distractor." : duplicate ? "Enter a different choice." :
          positionDependent(distractor) ? "Remove references to choice positions." :
          /[\p{Cc}\p{Cs}]/u.test(distractor.trim()) ? "Keep this choice on one line." : undefined;
        const fieldError = id + "-distractor-" + index;
        return <label key={index} className="block text-sm font-semibold">
          Distractor {index + 1}
          <textarea maxLength={CHOICE_LIMIT} aria-invalid={Boolean(issue)} aria-describedby={issue ? fieldError : undefined}
            value={distractor} onChange={event => change({
              customDistractors: [0, 1, 2].map(slot => slot === index ? event.currentTarget.value : value.customDistractors?.[slot] ?? ""),
            })} className={controlClass + " mt-1 block min-h-11 w-full resize-y py-2 font-normal"} />
          {issue && <span id={fieldError} className="mt-1 block font-normal text-error-text">{issue}</span>}
        </label>;
      })}
    </div>}
    {(custom || requested) && <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-semibold">Review formats</legend>
      <p className="text-sm text-muted">{canAnswerAlone ? "Enable standalone formats only if the question makes sense without any displayed choices." : "Revise the question so it stands on its own to enable more formats."}</p>
      <div className="flex flex-wrap gap-x-4">
        {REVIEW_TYPES.map(type => {
          const selected = requested ?? (custom ? ["multiple-choice"] : REVIEW_TYPES);
          const checked = selected.includes(type);
          return <label key={type} className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className={checkboxClassName + " size-4 shrink-0"} checked={checked}
              disabled={(type === "multiple-choice" && custom) || (type !== "multiple-choice" && !canAnswerAlone && !checked)}
              onChange={() => {
                change({ supportedReviewTypes: REVIEW_TYPES.filter(candidate =>
                  candidate === type ? !checked : selected.includes(candidate)) });
              }} />
            {QUIZ_TYPE_LABELS[type]}
          </label>;
        })}
      </div>
    </fieldset>}
    {error && <p id={id + "-error"} role="status" className="text-sm text-error-text">{error}</p>}
  </fieldset>;
}
