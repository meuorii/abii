import { normalizeText, parseEnumeration } from "@/lib/quiz/normalize";

export const SUPPORT_LIMIT = 1000;
type Support = { hint?: unknown; explanation?: unknown };
type Context = { question: string; answer: string; flashcardType: string; statement?: string | null; options?: string[]; aliases?: string[] };

function words(value: string) {
  return normalizeText(value.normalize("NFKC")).replace(/\p{Cf}/gu, "")
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/\b(\d+)\s*\/\s*(\d+)\b/g, (raw, a, b) => Number(b) ? String(Number(a) / Number(b)) : raw)
    .replace(/\b\d+(?:\.\d+)?\b/g, number => String(Number(number)))
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

function exposes(text: string, context: Context) {
  const normalized = words(text);
  if (/\b(?:answer|option|choice) (?:is )?[abcd]\b/i.test(normalized)) return true;
  if (/\b(?:statement|proposal|proposed answer|judgment) (?:is |seems )?(?:in)?correct\b/.test(normalized)) return true;
  if (!normalized || /^(?:n a|none|null|placeholder|not provided)$/.test(normalized) || normalized === words(context.question)) return true;
  if (/\b(?:true|false|correct option|incorrect option|the answer is|the statement is|rule out|eliminate option)\b/i.test(normalized)) return true;
  const answers = context.flashcardType === "items" ? parseEnumeration(context.answer) : [context.answer];
  const terms = [...answers, ...(context.aliases ?? []), ...(context.options ?? []).flatMap(option => option.split("\n")),
    ...(context.statement?.split("\n") ?? [])];
  return terms.some(term => {
    const parts = [term, ...term.split(/\s+(?:aka|also known as|or)\s+|[()]/i)];
    return parts.some(part => {
      const key = words(part);
      if (!key) return !!part.trim() && text.includes(part.trim());
      if ((" " + normalized + " ").includes(" " + key + " ")) return true;
      if (/^[A-Z]{2,8}$/.test(part.trim())) {
        const initials = normalized.split(" ").map(word => word[0]).join("");
        return initials.includes(key);
      }
      return false;
    });
  });
}

/** Validate authored text strictly. At untrusted generation and quiz boundaries retain only safe fields. */
export function checkSupport(input: Support, context: Context) {
  const safe: { hint?: string; explanation?: string } = {};
  const errors: Partial<Record<keyof Support, string>> = {};
  for (const field of ["hint", "explanation"] as const) {
    const raw = input[field] ?? "";
    const label = field === "hint" ? "Hint" : "Explanation";
    if (typeof raw !== "string" || raw.trim().length > SUPPORT_LIMIT) {
      errors[field] = label + " must be text of at most 1,000 characters.";
      continue;
    }
    const text = raw.trim();
    if (!text) continue;
    if (exposes(text, context) || (safe.hint && (exposes(safe.hint + " " + text, context) ||
        exposes(text + " " + safe.hint, context) || words(safe.hint) === words(text)))) {
      errors[field] = label + " may repeat the question or reveal the answer. Give a different clue or leave it blank.";
    } else safe[field] = text;
  }
  const field: keyof Support | undefined = errors.hint ? "hint" : errors.explanation ? "explanation" : undefined;
  return { safe, issue: field ? { field, error: errors[field]! } as const : undefined };
}
