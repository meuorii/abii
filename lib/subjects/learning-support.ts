import { normalizeText, parseEnumeration } from "@/lib/quiz/normalize";

export const SUPPORT_LIMIT = 1000;
export type ExplanationMode = "guided" | "after-answer";
type Support = { hint?: unknown; explanation?: unknown; explanationMode?: unknown };
type Context = { question: string; answer: string; flashcardType: string; statement?: string | null; aliases?: string[] };

function words(value: string) {
  return normalizeText(value.normalize("NFKC")).replace(/\p{Cf}/gu, "")
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/\b(\d+)\s*\/\s*(\d+)\b/g, (raw, a, b) => Number(b) ? String(Number(a) / Number(b)) : raw)
    .replace(/\b\d+(?:\.\d+)?\b/g, number => String(Number(number)))
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

const placeholder = /^(?:n a|none|null|placeholder|not provided)$/;
const statementVerdict = /\b(?:(?:this|that|it|the statement|the proposed answer) (?:is|seems) (?:not )?(?:true|false|correct|incorrect)|(?:choose|select|mark|answer) (?:true|false))\b/;
const explicitChoice = /\b(?:(?:the )?(?:correct )?answer (?:is|should be)|(?:the )?correct (?:choice|option) is|(?:choose|select|pick|mark) (?:option |choice |answer )?[a-d]\b|(?:option|choice) [a-d] (?:is correct|is the answer)|(?:correct answer|answer key) [a-d]\b)/;
const identity = /^(?:is|are|was|were|functions as|acts as|equals|names|identifies|receives|is the correct)\b/;
const common = /^(?:a|an|the|is|are|am|was|were|be|been|being|has|have|had|do|does|did|to|of|in|on|at|it|as|or|and|by|for|with|can|will|may|must|no|not|yes)$/;

function contains(text: string, term: string) {
  return (" " + text + " ").includes(" " + term + " ");
}

function guidanceIssue(text: string, context: Context) {
  const normalized = words(text);
  const question = words(context.question);
  if (!normalized || placeholder.test(normalized)) return "Replace the placeholder with useful guidance or leave it blank.";
  if (normalized === question) return "Give a clue or teach the concept instead of repeating the question.";
  if (/^(?:option|choice|letter) [a-d]$/.test(normalized) || /^(?:corrected sentence|final solution)\b/.test(normalized) || explicitChoice.test(normalized) || statementVerdict.test(normalized) ||
      (context.statement && /^(?:true|false|correct|incorrect)\b/.test(normalized))) {
    return "Remove the explicit answer, answer letter or judgment.";
  }

  const answers = context.flashcardType === "items" ? parseEnumeration(context.answer) : [context.answer];
  const keys = answers.map(words).filter(Boolean);
  if (keys.length > 1 && keys.every(key => contains(normalized, key))) return "Teach the rule without listing the complete answer set.";
  const names = [...answers, ...(context.aliases ?? [])];
  for (const name of names) {
    for (const part of [name, ...name.split(/\s+(?:aka|also known as|or)\s+|[()]/i)]) {
      const key = words(part);
      if (!key || !contains(normalized, key)) continue;
      const selected = ["choose", "select", "pick", "use", "enter", "write", "consider", "try", "think of", "think about", "recall"].some(verb =>
        normalized === verb + " " + key || normalized === verb + " the " + key);
      const direct = !common.test(key) && ["it is", "that is", "should be", "replace it with", "the correct form is", "the result is", "equals"]
        .some(prefix => contains(normalized, prefix + " " + key));
      if (key === normalized || direct || (!common.test(key) && ["a ", "an ", "the "].some(article => normalized === article + key)) || selected) return "Remove the direct identification of the answer.";
      if (common.test(key)) continue;
      const at = (" " + normalized + " ").indexOf(" " + key + " ");
      const next = normalized.slice(Math.max(0, at + key.length)).trimStart();
      if ((keys.length === 1 && !contains(question, key)) ||
          (/^-?\d+(?: \d+)?$/.test(key) && (/[=≈]/u.test(text) || /^(?:result|equals|gives|totals?)\b/.test(normalized))) ||
          (at <= 2 && identity.test(next))) return "Guide the learner without stating the answer or completed solution.";
    }
    if (/^[A-Z]{2,8}$/.test(name.trim())) {
      const initials = normalized.split(" ").map(word => word[0]).join("");
      if (initials.includes(words(name))) return "Avoid spelling out the answer’s initials.";
    }
  }
  const proposed = context.statement && words(context.statement);
  if (proposed && normalized === proposed && !common.test(proposed)) return "Avoid repeating the proposed answer as the guidance.";
}

/** Check crafted guidance conservatively. Legacy explanations need an explicit guided classification. */
/** Validate an authored rationale for delivery after grading. */
export function checkExplanation(value: unknown) {
  const field = "explanation" as const;
  const raw = value ?? "";
  if (typeof raw !== "string" || raw.trim().length > SUPPORT_LIMIT) {
    return { issue: { field, error: "Explanation must be text of at most 1,000 characters." } };
  }
  const text = raw.trim();
  if (!text) return {};
  if (/^(?:n a|none|null|placeholder|not provided)$/.test(words(text)) ||
      /[\p{Cc}\p{Cs}]/u.test(text.replace(/[\r\n\t]/g, ""))) {
    return { issue: { field, error: "Enter an explanation or leave it blank." } };
  }
  return { value: text };
}

export function checkSupport(input: Support, context: Context) {
  const explanation = checkExplanation(input.explanation);
  const raw = input.hint ?? "";
  const hint = typeof raw === "string" ? raw.trim() : "";
  const hintIssue = typeof raw !== "string" || hint.length > SUPPORT_LIMIT
    ? "Hint must be text of at most 1,000 characters."
    : /[\p{Cc}\p{Cs}]/u.test(hint.replace(/[\r\n\t]/g, ""))
      ? "Enter a valid hint or leave it blank."
      : hint ? guidanceIssue(hint, context) : undefined;
  const mode = input.explanationMode;
  const validMode = mode === undefined || mode === "guided" || mode === "after-answer";
  const explanationIssue = !validMode ? "Choose when the explanation should appear." :
    explanation.issue?.error ?? (mode === "guided" && explanation.value ? guidanceIssue(explanation.value, context) : undefined);
  const explanationMode: ExplanationMode | undefined = explanation.value && !explanationIssue && (mode === "guided" || mode === "after-answer") ? mode : undefined;
  return {
    safe: {
      ...(!hintIssue && hint && { hint }),
      ...(!explanationIssue && explanation.value && { explanation: explanation.value }),
      ...(explanationMode && { explanationMode }),
    },
    issue: hintIssue ? { field: "hint" as const, error: hintIssue } :
      explanationIssue ? { field: "explanation" as const, error: explanationIssue } : undefined,
  };
}