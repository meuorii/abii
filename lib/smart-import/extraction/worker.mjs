import { parentPort, workerData } from "node:worker_threads";
import { officeText } from "./office.mjs";

// Only these fixed messages may cross the worker boundary.
class ExtractionError extends Error {}
function refuse(message) { throw new ExtractionError(message); }
const protectedFile = "Remove password protection or encryption before importing this file.";
const damaged = "This document appears damaged or incomplete. Export a new copy and try again.";
const tooLarge = "This document exceeds safe reading limits. Split it into smaller sections.";
const unsafe = "This document contains unsupported active or linked content. Export a plain, unprotected copy.";
const { bytes, ext, limits } = workerData;
const segments = [];
const warnings = new Set();
let characters = 0;
let graphics = false;
function add(source, value) {
  const text = value.replace(/[^\S\n]+/g, " ").replace(/ *\n */g, "\n").trim();
  if (!text) return;
  characters += text.length;
  if (characters > 160_000 || segments.length >= 5000) refuse(tooLarge);
  segments.push({ source, text });
}

async function pdfText() {
  const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
  if (!data.subarray(-1024).includes("%%EOF")) refuse(damaged);
  graphics = /\/Subtype\s*\/Image\b/.test(data.toString("latin1"));
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    data: bytes, stopAtErrors: true, useWorkerFetch: false, useWasm: false,
    disableFontFace: true, enableXfa: false, maxImageSize: 0, useSystemFonts: false,
    isOffscreenCanvasSupported: false, disableAutoFetch: true, verbosity: 0,
    BinaryDataFactory: class { async fetch() { throw new Error("No external resources"); } },
  });
  const doc = await task.promise;
  if (doc.numPages > Math.min(limits.pages, 100)) refuse("This PDF exceeds the page limit. Upload a shorter section.");
  if ((await doc.getMetadata()).info.EncryptFilterName) refuse(protectedFile);
  if (await doc.hasJSActions() || await doc.getAttachments()) refuse(unsafe);
  const missing = [];
  let failed = false;
  for (let i = 1; i <= doc.numPages; i++) {
    try {
      const page = await doc.getPage(i);
      if (await page.getJSActions()) refuse(unsafe);
      let text = "";
      for await (const group of page.streamTextContent()) {
        for (const item of group.items) {
          if (!("str" in item)) continue;
          text += item.str + (item.hasEOL ? "\n" : "");
          if (characters + text.length > 160_000) refuse(tooLarge);
        }
      }
      if (text.trim()) add("Page " + i, text);
      else missing.push(i);
      page.cleanup();
    } catch (error) {
      if (error instanceof ExtractionError) throw error;
      failed = true;
      missing.push(i);
    }
  }
  if (failed && !segments.length) refuse(damaged);
  if (missing.length) warnings.add("Could not read text on PDF pages " + missing.join(", ") + ".");
  warnings.add("Only PDF text was read. Images, diagrams and handwriting may be missing.");
  await task.destroy();
}

try {
  if (ext === "pdf") await pdfText();
  else graphics = await officeText(Buffer.from(bytes), ext, limits, { add, warnings, refuse, damaged, tooLarge, unsafe, protectedFile });
  if (!segments.some(({ text }) => /[\p{L}\p{N}]/u.test(text))) {
    if (graphics) refuse("No readable text found. This may be a scan or image-only file. OCR is not supported.");
    if (ext === "pdf") refuse("No meaningful PDF text found. Choose a text-based document. OCR is not supported.");
    refuse("No meaningful text found. Choose a document with written study material.");
  }
  if (graphics && ext !== "pdf") warnings.add("Images and diagrams were skipped. Only written text was read.");
  parentPort.postMessage({ segments, warnings: [...warnings] });
} catch (error) {
  parentPort.postMessage({ error: error instanceof ExtractionError ? error.message :
    error?.name === "PasswordException" ? protectedFile : damaged });
}
