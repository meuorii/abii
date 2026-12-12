import "server-only";
import { countTokens, setMergeCacheSize } from "gpt-tokenizer/encoding/o200k_harmony";
import { ImportError } from "./errors";

// No cross-request merge cache of untrusted text.
setMergeCacheSize(0);

export type Segment = { source: string; text: string };
export type Passage = Segment & { ref: number };
const PASSAGE_BYTES = 3000;
const INPUT_TOKENS = 4200;

export function estimate(text: string) {
  try { return countTokens(text); }
  catch { throw new ImportError("The document contains unsupported control sequences. Export plain study text."); }
}

/** Remove only repeated short page furniture, retaining section labels separately. */
export function prepare(segments: Segment[]) {
  const edges = new Map<string, number>();
  const pages = segments.map(({ source, text }) => {
    const lines = text.normalize("NFC").split(/\r?\n/).map(line => line.replace(/\s+/gu, " ").trim()).filter(Boolean);
    if (lines.length > 2 && /^page /i.test(source)) {
      for (const edge of new Set([lines[0], lines[lines.length - 1]])) {
        if (edge.length < 90) edges.set(edge, (edges.get(edge) ?? 0) + 1);
      }
    }
    return { source, lines };
  });
  const chunks: Passage[][] = [];
  let chunk: Passage[] = [];
  let tokens = 2;
  let ref = 0;
  for (const { source, lines } of pages) {
    const text = lines.filter((line, index) =>
      (index > 0 && index < lines.length - 1) || (edges.get(line) ?? 0) < 3,
    ).join("\n");
    // Split on sentence / paragraph boundaries where possible, even for a one-line PDF.
    let part = "";
    function flush() {
      if (!part.trim()) return;
      const passage = { ref: ++ref, source, text: part.trim() };
      const cost = estimate(JSON.stringify(JSON.stringify({ ref, text: passage.text }))) + 1;
      if (tokens + cost > INPUT_TOKENS && chunk.length) {
        chunks.push(chunk);
        chunk = [];
        tokens = 2;
      }
      tokens += cost;
      chunk.push(passage);
      part = "";
    }
    let size = 0;
    for (const token of text.match(/\S{1,250}\s*|\s+/gu) ?? []) {
      const cost = Buffer.byteLength(JSON.stringify(token));
      if (size + cost > PASSAGE_BYTES - 64 || (size > 1200 && /[.!?]\s+$|\n$/.test(part))) {
        flush();
        size = 0;
      }
      part += token;
      size += cost;
    }
    flush();
  }
  if (chunk.length) chunks.push(chunk);
  if (!chunks.length) throw new ImportError("No useful text remained. Choose a document with more study material.");
  return chunks;
}

export function omitted(chunks: Passage[][]) {
  const first = chunks[0][0].source;
  const last = chunks[chunks.length - 1].at(-1)!.source;
  return "Partial coverage. Text was omitted from " + first + (first === last ? "." : " through " + last + ".");
}
