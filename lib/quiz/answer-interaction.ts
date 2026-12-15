import type { PublicQuestion } from "./types";
import { MAX_TYPED_ANSWER_LENGTH, MAX_ENUM_ITEM_LENGTH, ENUM_MAX_ITEMS } from "./config";

export function readAutoSubmit(value: string | null) {
  return value !== "false";
}

export function answerPayload(q: PublicQuestion, choice: number | boolean | null, text: string, items: string[]) {
  switch (q.type) {
    case "true-false":
      return typeof choice === "boolean" ? { truth: choice } : null;
    case "multiple-choice":
    case "enumeration-multiple-choice":
      return typeof choice === "number" && Number.isInteger(choice) && choice >= 0 && choice < (q.options?.length ?? 0)
        ? { selectedIndex: choice } : null;
    case "identification":
      return text.trim() && text.length <= MAX_TYPED_ANSWER_LENGTH ? { answer: text } : null;
    case "enumeration-identification": {
      if (!q.itemCount || q.itemCount > ENUM_MAX_ITEMS) return null;
      const answers = items.slice(0, q.itemCount).map(item => item.trim()).filter(Boolean);
      return answers.length && answers.every(item => item.length <= MAX_ENUM_ITEM_LENGTH) ? { answers } : null;
    }
  }
}

export function plainKey(event: Pick<KeyboardEvent, "isComposing" | "keyCode" | "repeat" | "defaultPrevented" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">) {
  return !event.defaultPrevented && !event.isComposing && event.keyCode !== 229 && !event.repeat &&
    !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
}

export function choiceShortcut(q: PublicQuestion, key: string) {
  if (q.type === "true-false" && /^[tf]$/i.test(key)) return key.toLowerCase() === "t";
  if ((q.type === "multiple-choice" || q.type === "enumeration-multiple-choice") &&
    /^[1-4]$/.test(key) && Number(key) <= (q.options?.length ?? 0)) return Number(key) - 1;
  return null;
}
