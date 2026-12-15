export const FIELD_LABELS = ["Question", "Answer", "Hint", "Explanation"] as const;
const reserved = [...FIELD_LABELS, "ENUMERATION"];

export function looksStructured(line: string) {
  return /^\s*\[\s*(?:question|answer|hint|explanation)\b/i.test(line) ||
    (!line.includes("\t") && FIELD_LABELS.filter(label => line.toLowerCase().includes("[" + label.toLowerCase() + "]")).length >= 2);
}

export function structuredFields(line: string) {
  const fail = (code: string, message: string) => ({ code, message } as const);
  if (line.includes("\t")) return fail("embedded-tab", "Replace tabs with spaces in Strict Structured lines.");
  const damaged = /\[(Question|Answer|Hint|Explanation)(?![\p{L}\p{N}_]|\])/iu.exec(line);
  if (damaged) return fail("malformed-label", "Use the exact [" + damaged[1] + "] label with both brackets.");

  const markers = [];
  for (const marker of line.matchAll(/\[( *[A-Za-z][A-Za-z0-9 _-]{0,39})\]/g)) {
    const [literal, name] = marker;
    const exact = reserved.find(label => label.toLowerCase() === name.trim().toLowerCase());
    const separated = (marker.index === 0 || line[marker.index - 1] === " ") &&
      (marker.index + literal.length === line.length || line[marker.index + literal.length] === " ");
    if (!exact && (!separated || /^[A-Za-z]$/.test(name))) continue;
    if (!exact) return fail("unsupported-label", "Unsupported marker " + literal + ". Use Enhanced TSV for bracketed content that looks like a field label.");
    if (name !== exact || !separated) return fail("malformed-label", "Use the exact [" + exact + "] marker with spaces between fields.");
    markers.push({ name, start: marker.index, end: marker.index + literal.length });
  }
  const labels = markers.filter(marker => marker.name !== "ENUMERATION");
  for (const label of FIELD_LABELS) {
    if (labels.filter(marker => marker.name === label).length > 1) return fail("duplicate-label", "Repeated [" + label + "] label. Use one record per line.");
  }
  if (!labels.some(marker => marker.name === "Question")) return fail("missing-label", "Missing [Question] label.");
  if (labels[0].name !== "Question") return fail("field-order", "Put [Question] before the other field labels.");
  if (line.slice(0, labels[0].start).trim()) return fail("leading-text", "Start the line with [Question].");
  for (const [index, label] of FIELD_LABELS.entries()) {
    if (!labels.some(marker => marker.name === label)) {
      return fail("missing-label", "Missing [" + label + "] label. Keep every label even when optional content is empty.");
    }
    if (labels[index].name !== label) return fail("field-order", "Expected [" + label + "] before [" + labels[index].name + "].");
  }
  const enumerations = markers.filter(marker => marker.name === "ENUMERATION");
  if (enumerations.length > 1 || (enumerations[0] && (enumerations[0].start < labels[0].end ||
      enumerations[0].start >= labels[1].start || line.slice(labels[0].end, enumerations[0].start).trim()))) {
    return fail("enumeration-marker", "Put [ENUMERATION] immediately after [Question] and use it once.");
  }
  return { fields: labels.map((marker, index) => line.slice(marker.end, labels[index + 1]?.start).trim()) };
}
