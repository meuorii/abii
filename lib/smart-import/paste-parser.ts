import { looksStructured, structuredFields } from "./structured-record";
import { checkCardSupport, choiceTextKey, REVIEW_TYPES, validateChoices, type ChoiceConfig } from "@/lib/subjects/flashcard-choices";
import { SUPPORT_LIMIT } from "@/lib/subjects/learning-support";
import { ENUM_MAX_ITEMS } from "@/lib/quiz/config";
import { QUESTION_LIMIT, STANDARD_ANSWER_LIMIT, validateDraft } from "@/lib/subjects/flashcard-draft";
import type { DraftCard } from "./contract";

export type Separators = { field: string; record: string; literalTabs?: true };
export type PasteFormat = "auto" | "enhanced" | "structured" | Separators;
type PastedCard = ChoiceConfig & Pick<DraftCard, "question" | "answer" | "flashcardType" | "hint" | "explanation" | "explanationMode" | "supportIssue"> & { row: number };
type ParseResult = {
  cards: PastedCard[];
  issues: { row: number; message: string; code?: string }[];
  suggestedFormat?: "structured" | "enhanced" | "classic";
  detected: Separators | null;
  error: string | null;
};

// The existing bulk writer accepts 100 cards. Allow every field at its full
// UTF-16 schema limit in three-byte UTF-8, plus delimiters and formatting.
export const PASTE_CARD_LIMIT = 100;
export const PASTE_ROW_LIMIT = PASTE_CARD_LIMIT * 2;
export const PASTE_BYTE_LIMIT = 2_200_000;
export const SEPARATOR_LIMIT = 16;
const ambiguous = "This format is ambiguous. Choose the separators under Import format.";
const tooManyRows = "Use at most 200 rows. Split this text into smaller batches.";
const fence = "```";
const enumerationMarker = "[ENUMERATION]";
const enumerationFormat = "Use Tab + New line for [ENUMERATION] rows. Separate the answers with semicolons.";
const canonical = { field: "\t", record: "\n" };

function marked(text: string) {
  return text.trimStart().startsWith(enumerationMarker);
}

function fail(error: string): ParseResult {
  return { cards: [], issues: [], detected: null, error };
}

function separatorsValid({ field, record }: Separators) {
  const literal = (value: string) => value.length <= SEPARATOR_LIMIT && !!value.trim() && !/[\p{Cc}\p{Cs}]/u.test(value);
  return (field === "\t" || literal(field)) && (record === "\n" || literal(record))
    && !field.includes(record) && !record.includes(field) && !(field === "," && record.includes('"'));
}

// Quoted CSV is limited to a single physical line. An extra unquoted comma
// is ambiguous, never a reason to drop the remainder of the answer.
function commaFields(line: string) {
  const fields: string[] = [];
  let start = 0, quoted = false;
  for (let i = 0; i <= line.length; i++) {
    if (line[i] === '"') {
      if (quoted && line[i + 1] === '"') i++;
      else quoted = !quoted;
    } else if (i === line.length || (!quoted && line[i] === ",")) {
      if (quoted || fields.length === 2) return null;
      const value = line.slice(start, i).trim();
      if (value.includes('"')) {
        if (!value.startsWith('"') || !value.endsWith('"')) return null;
        const inner = value.slice(1, -1);
        if (inner.replace(/""/g, "").includes('"')) return null;
        fields.push(inner.replace(/""/g, '"'));
      } else fields.push(value);
      start = i + 1;
    }
  }
  return fields;
}

function records(text: string, { field, record }: Separators) {
  if (record === "\n" || field !== "," || !text.includes('"')) {
    return text.split(record, PASTE_ROW_LIMIT + 2);
  }
  // Protect a semicolon or custom delimiter inside a quoted CSV field.
  const rows: string[] = [];
  let start = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '"') {
      if (quoted && text[i + 1] === '"') i++;
      else quoted = !quoted;
    } else if (!quoted && text.startsWith(record, i)) {
      rows.push(text.slice(start, i));
      if (rows.length > PASTE_ROW_LIMIT + 1) return rows;
      start = i + record.length;
      i = start - 1;
    }
  }
  rows.push(text.slice(start));
  return rows;
}

function parseRows(text: string, detected: Separators, offset: number, mode?: "enhanced" | "structured"): ParseResult {
  const { field, record } = detected;
  const rows = records(text, detected);
  if (rows.at(-1) === "") rows.pop(); // One optional trailing record terminator.
  if (rows.length > PASTE_ROW_LIMIT) return fail(tooManyRows);
  if ((field !== canonical.field || record !== canonical.record) &&
      (rows.some(marked) || text.split("\n").some(marked))) {
    // Refuse before interpreting fragments of an enumeration as separate cards.
    return fail(enumerationFormat);
  }
  const cards: PastedCard[] = [];
  const issues: ParseResult["issues"] = [];
  for (const [index, line] of rows.entries()) {
    const row = index + 1 + (record === "\n" ? offset : 0);
    if (mode === "structured" && !line.trim()) continue;
    const structured = mode === "structured" ? structuredFields(line.replace(/^ +/, "")) : undefined;
    if (structured && "message" in structured) {
      issues.push({ row, code: structured.code, message: structured.message });
      continue;
    }
    const split = line.indexOf(field);
    const parts = structured?.fields ?? (mode === "enhanced" ? line.split("\t", 5) : field === "," ? commaFields(line) :
      split < 0 ? [line] : [line.slice(0, split), line.slice(split + field.length)]);
    const rawQuestion = parts?.[0]?.trim() ?? "";
    const enumeration = marked(rawQuestion);
    const question = enumeration ? rawQuestion.slice(enumerationMarker.length).trim() : rawQuestion;
    const answer = parts?.[1]?.trim() ?? "";
    let message = "";
    if (mode === "enhanced" && parts?.length !== 4) message = "Enhanced rows need exactly four tab-separated fields, including empty columns.";
    else if (!parts || (field === "," && line.trim().includes("\n"))) message = "Malformed CSV. Quote fields containing commas and keep each pair on one line.";
    else if (!question) message = "Missing question.";
    else if (parts.length < 2) message = "Missing question and answer separator.";
    else if (!answer) message = "Missing answer.";
    else if (mode && [parts[2], parts[3]].some(value => value && value.trim().length > SUPPORT_LIMIT)) message = "Hint and Explanation must be 1,000 characters or fewer.";
    else if (question.length > QUESTION_LIMIT) message = "The question exceeds " + QUESTION_LIMIT + " characters.";
    else if (enumeration) {
      if (field !== canonical.field || record !== canonical.record) return fail(enumerationFormat);
      // Keep empty parts and detect excess items. Never filter invalid items out.
      const items = answer.split(";", ENUM_MAX_ITEMS + 1).map(item => item.trim());
      if (parts[1].includes("\t") || items.some(item => /^(?:[\p{Nd}]+\.(?=\s|$)|\(?[\p{Nd}]+\)|[-*•–]\s)/u.test(item))) {
        message = mode === "structured" ? "Separate items with semicolons and leave out numbering and bullets." : "Use a single tab between fields and leave numbering and bullets out of the answers.";
      } else {
        const validated = validateDraft({ type: "items", question, answer: "", items, hint: "", topicId: "paste" }, ["paste"]);
        if ("error" in validated) message = validated.error;
        else cards.push({ row, question: validated.payload.question, answer: validated.payload.answer, flashcardType: "items" });
      }
    } else if (answer.length > STANDARD_ANSWER_LIMIT) message = "The answer exceeds " + STANDARD_ANSWER_LIMIT + " characters.";
    else cards.push({ row, question, answer, flashcardType: "standard" });
    if (mode && !message && parts) {
      const card = cards[cards.length - 1];
      const options = structured?.options;
      const matches = options?.filter(option => choiceTextKey(option) === choiceTextKey(card.answer));
      const tokens = structured?.review?.split(",").map(token => token.trim());
      const supportedReviewTypes = tokens?.map(token => REVIEW_TYPES[["MC", "ID", "TF"].indexOf(token)]);
      const choice = validateChoices({
        choiceMode: options ? "custom" : undefined,
        customDistractors: options?.filter(option => choiceTextKey(option) !== choiceTextKey(card.answer)),
        supportedReviewTypes,
      }, card);
      if ((matches && matches.length !== 1) || choice.error !== undefined) {
        cards.pop();
        issues.push({ row, code: "invalid-choices", message: matches && matches.length !== 1
          ? "The Answer must match exactly one of the four choices, including capitalization and punctuation."
          : choice.error! });
        continue;
      }
      Object.assign(card, choice.config);
      const support = { hint: parts[2]?.trim(), explanation: parts[3]?.trim(), explanationMode: "guided" as const };
      const { safe, issue } = checkCardSupport(support, card);
      if (issue) Object.assign(card, { ...support, supportIssue: issue });
      else Object.assign(card, safe);
    }
    if (message) issues.push({ row, message, ...(mode === "structured" && {
      code: !question ? "empty-question" : !answer ? "empty-answer" : enumeration ? "invalid-enumeration" : "field-limit",
    }) });
  }
  if (cards.length > PASTE_CARD_LIMIT) return fail("Review at most 100 flashcards at once. Split this batch.");
  return { cards, issues, detected, error: null };
}

function detect(text: string, offset: number): ParseResult {
  // A literal tab is the strongest signal. Later tabs belong to the answer.
  if (text.includes("\t") || text.split("\n").some(marked)) return parseRows(text, canonical, offset);
  const pipe = text.includes("|"), comma = text.includes(",");
  if (!pipe && !comma) return fail("Format not recognized. Use a tab between fields or choose an import format.");
  const candidates: ParseResult[] = [];
  for (const field of ["|", ","]) {
    if (!text.includes(field)) continue;
    if (text.includes(";") && !text.trim().includes("\n")) {
      const separated = parseRows(text, { field, record: ";" }, offset);
      if (separated.error) return separated;
      if (separated.cards.length >= 2) {
        candidates.push(separated);
        continue;
      }
    }
    const result = parseRows(text, { field, record: "\n" }, offset);
    if (result.error) return result;
    if (field === "|" || text.includes('"') || (result.cards.length >= 2 && /,\S/.test(text))) candidates.push(result);
  }
  if (candidates.length !== 1) return fail(ambiguous);
  return candidates[0];
}

/** Pure and shared by the editor preview and the authoritative POST boundary. */
export function parsePaste(text: string, format: PasteFormat = "auto"): ParseResult {
  if (text.length > PASTE_BYTE_LIMIT || new TextEncoder().encode(text).length > PASTE_BYTE_LIMIT) {
    return fail("This paste exceeds 2.2 MB. Split it into smaller batches.");
  }
  if (!text.length) return fail("Paste your flashcards to continue.");
  if (!text.trim()) return fail("This paste contains only whitespace. Add a question and answer.");
  if (/(?![\r\n\t])[\p{Cs}\p{Cc}]/u.test(text)) return fail("Remove invalid text characters before importing.");
  if (format !== "auto" && format !== "enhanced" && format !== "structured" && !separatorsValid(format)) {
    return fail("Choose two different, non-overlapping separators of 1 to 16 characters.");
  }
  if (format === "structured" && /\r(?!\n)|[\u2028\u2029]/u.test(text)) {
    return fail("Use LF or CRLF line endings for Strict Structured records.");
  }
  const lines = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n", PASTE_ROW_LIMIT + 5);
  if (lines.length >= PASTE_ROW_LIMIT + 5) return fail(tooManyRows);
  let offset = 0;
  const fenced = (line: string) => line.trimStart().startsWith(fence);
  if (lines.some(fenced)) {
    while (!lines.at(-1)?.trim()) lines.pop();
    while (!lines[0].trim()) { lines.shift(); offset++; }
    const opening = lines[0].trim().toLowerCase();
    if (![fence, fence + "text", fence + "plaintext", fence + "txt"].includes(opening) ||
        lines.at(-1)?.trim() !== fence || lines.length < 3 || lines.slice(1, -1).some(fenced)) {
      return fail("Use just one plain-text code block or remove the code fences.");
    }
    lines.shift();
    lines.pop();
    offset++;
  }
  if (lines.length > PASTE_ROW_LIMIT + Number(lines.at(-1) === "")) return fail(tooManyRows);
  const content = lines.join("\n");
  if (!content.trim()) return fail("Paste at least one question and answer.");
  const structured = lines.some(looksStructured);
  const tsv = lines.some(line => {
    const columns = line.split("\t", 5);
    return columns.length === 4 && !!columns[0].trim() && !!columns[1].trim() && !looksStructured(line);
  });
  if (structured && tsv) return fail("This paste mixes Strict Structured and Enhanced TSV. Separate the formats into different batches.");
  if (structured && format !== "structured") return { ...fail("Structured format detected. Switch to Strict Structured to validate these lines."), suggestedFormat: "structured" };
  if (tsv && (format === "structured" || format === "auto" || (typeof format === "object" && format.field === "\t" && format.record === "\n" && !format.literalTabs))) {
    return { ...fail("Four-column TSV detected. Switch to Enhanced TSV to keep answers and support separate."), suggestedFormat: "enhanced" };
  }
  const nonblank = lines.filter(line => line.trim());
  if (!structured && (format === "structured" || format === "enhanced") && nonblank.every(line => {
    const columns = line.split("\t", 3);
    return columns.length === 2 && columns.every(column => column.trim());
  })) return { ...fail("Two-column TSV detected. Switch to Classic to import these questions and answers."), suggestedFormat: "classic" };
  if (format === "structured" || format === "enhanced") return parseRows(content, canonical, offset, format);
  return format === "auto" ? detect(content, offset) : parseRows(content, format, offset);
}
