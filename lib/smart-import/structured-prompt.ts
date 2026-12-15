import { defaultSupport, generationPolicy, supportPolicy } from "./generation-policy";
import { FIELD_LABELS } from "./structured-record";
import { PASTE_CARD_LIMIT } from "./paste-parser";

export function structuredPrompt(preferences = defaultSupport) {
  const example = (question: string, answer: string, hint = "", explanation = "") =>
    FIELD_LABELS.map((label, index) => "[" + label + "]" +
      (index === 0 ? " " + question : index === 1 ? " " + answer :
        index === 2 && preferences.hints && hint ? " " + hint :
          index === 3 && preferences.explanations && explanation ? " " + explanation : "")).join(" ");

  return [
    ...generationPolicy,
    supportPolicy(preferences),
    "Use one physical line per flashcard in this exact case-sensitive order: [Question] Question content [Answer] Answer content [Hint] Hint content [Explanation] Explanation content. Keep every label even when its field is empty. Never repeat a field label inside content. Use spaces between fields. Do not insert tabs or line breaks inside a record.",
    "For Enumeration, place [ENUMERATION] immediately after [Question] and separate answer items with semicolons.",
    example("What is the topmost node of a tree called?", "Root", "Picture the starting point of an upside-down family tree.", "A tree connects nodes in levels. You can follow links from one node to the next, like tracing branches on a family tree."),
    example("[ENUMERATION] Name the three common states of water.", "Solid;Liquid;Gas", "Picture the same material on a freezing day and a hot day.", "Temperature affects how particles move and how tightly they stay together."),
    example("What is a tree node without children called?", "Leaf Node"),
    "Return only flashcard records in one plain-text code block. Use newlines between cards. Omit headings, numbering, bullets, tables and commentary.",
    "For importing, each batch can contain up to " + PASTE_CARD_LIMIT + " cards. If the material needs more, keep all records and import them in separate batches within this limit.",
  ].join("\n\n");
}
