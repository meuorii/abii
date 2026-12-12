import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32, deflateRawSync } from "node:zlib";
import { extractDocument } from "@/lib/smart-import/extraction/index";
import mongoose from "mongoose";
import { generate } from "@/lib/smart-import/generate";
import { MODEL } from "@/lib/smart-import/config";
import { maxLimits } from "@/lib/smart-import/limits";
import { AdminSettings } from "@/models/AdminSettings";
import { SmartImport, ImportCounter } from "@/models/SmartImport";
import { Flashcard } from "@/models/Flashcard";
import { Subject } from "@/models/Subject";
import { Topic } from "@/models/Topic";

const limits = { fileMB: 4, pages: 100, slides: 100 };
function extract(bytes: Buffer, name = "guide.docx", mime = "application/octet-stream", overrides = {}) {
  return extractDocument(bytes, name, mime, { ...limits, ...overrides });
}

// Minimal local fixtures. Build offsets and checksums from the exact bytes under test.
function zip(parts: Record<string, string>) {
  const local: Buffer[] = [], central: Buffer[] = [];
  let offset = 0;
  for (const [filename, content] of Object.entries(parts)) {
    const name = Buffer.from(filename), data = Buffer.from(content), zipped = deflateRawSync(data);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(8, 8);
    head.writeUInt32LE(crc32(data), 14);
    head.writeUInt32LE(zipped.length, 18);
    head.writeUInt32LE(data.length, 22);
    head.writeUInt16LE(name.length, 26);
    local.push(head, name, zipped);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50);
    entry.writeUInt16LE(20, 4);
    head.copy(entry, 6, 4);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, name);
    offset += head.length + name.length + zipped.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(central.length / 2, 8);
  end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, directory, end]);
}

const ns = "http://schemas.openxmlformats.org/";
const relation = ns + "officeDocument/2006/relationships";
function office(word: boolean) {
  const main = word ? "word/document.xml" : "ppt/presentation.xml";
  const type = word ? "wordprocessingml.document" : "presentationml.presentation";
  return {
    "[Content_Types].xml": '<Types xmlns="' + ns + 'package/2006/content-types"><Override PartName="/' + main +
      '" ContentType="application/vnd.openxmlformats-officedocument.' + type + '.main+xml"/></Types>',
    "_rels/.rels": '<Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="r1" Type="' +
      relation + '/officeDocument" Target="' + main + '"/></Relationships>',
  };
}
const paragraph = (s: string) => "<w:p><w:r><w:t>" + s + "</w:t></w:r></w:p>";
function docx(body: string, extra = {}) {
  return zip({ ...office(true), "word/document.xml":
    '<w:document xmlns:w="' + ns + 'wordprocessingml/2006/main"><w:body>' + body + "</w:body></w:document>", ...extra });
}
function pptx() {
  function slide(text: string) {
    return '<p:sld xmlns:p="' + ns + 'presentationml/2006/main" xmlns:a="' + ns +
      'drawingml/2006/main"><a:p><a:r><a:t>' + text + "</a:t></a:r></a:p></p:sld>";
  }
  return zip({
    ...office(false),
    "ppt/presentation.xml": '<p:presentation xmlns:p="' + ns + 'presentationml/2006/main" xmlns:r="' + relation +
      '"><p:sldIdLst><p:sldId id="256" r:id="b"/><p:sldId id="257" r:id="a"/></p:sldIdLst></p:presentation>',
    "ppt/_rels/presentation.xml.rels": '<Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="a" Type="' +
      relation + '/slide" Target="slides/slide1.xml"/><Relationship Id="b" Type="' + relation + '/slide" Target="slides/slide2.xml"/></Relationships>',
    "ppt/slides/slide1.xml": slide(""),
    "ppt/slides/slide2.xml": slide("Second physical slide appears first."),
    "ppt/media/image.png": "opaque image",
  });
}
function pdf(text: string) {
  const stream = "BT /F1 12 Tf 60 640 Td (" + text + ") Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
  ];
  let body = "%PDF-1.4\n", xref = "xref\n0 7\n0000000000 65535 f \n";
  objects.forEach((obj, i) => {
    xref += String(body.length).padStart(10, "0") + " 00000 n \n";
    body += (i + 1) + " 0 obj\n" + obj + "\nendobj\n";
  });
  return Buffer.from(body + xref + "trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n" + body.length + "\n%%EOF");
}

test("PDF keeps physical page references and reports unreadable pages", async () => {
  const file = pdf("The SI unit of force is the newton.");
  const result = await extract(file, "Notes.PDF", "application/pdf");
  assert.deepEqual(result.segments, [{ source: "Page 2", text: "The SI unit of force is the newton." }]);
  assert.match(result.warnings.join(" "), /pages 1/);
  await assert.rejects(extract(file, "x.pdf", "application/pdf", { pages: 1 }), /page limit/);
  await assert.rejects(extract(pdf(""), "x.pdf"), /OCR/);
  await assert.rejects(extract(file.subarray(0, 60), "x.pdf"), /damaged/);
});

test("document through mocked provider to review reports real stages and partial coverage without library writes", async t => {
  const cache = globalThis.mongooseCache!;
  const prior = cache.conn;
  cache.conn = mongoose;
  const original = process.env;
  process.env = { ...original, SMART_IMPORT_PROVIDER: "groq", SMART_IMPORT_MODEL: MODEL, SMART_IMPORT_APPROVED: "true",
    GROQ_API_KEY: "fixture-only", SMART_IMPORT_CHUNKS: "1", SMART_IMPORT_RPM: "10", SMART_IMPORT_TPM: "8000" };
  t.after(() => { cache.conn = prior; process.env = original; });
  const find = (row: object) => ({ select() { return this; }, lean: () => row });
  t.mock.method(AdminSettings, "findById", () => find({ smartImport: { ...maxLimits, enabled: true } }));
  t.mock.method(SmartImport, "findOne", () => find({ expiresAt: new Date(Date.now() + 60_000) }));
  t.mock.method(SmartImport, "updateOne", () => ({ matchedCount: 1 }));
  t.mock.method(Subject, "exists", () => true);
  t.mock.method(Topic, "exists", () => true);
  t.mock.method(ImportCounter, "exists", () => false);
  t.mock.method(ImportCounter, "updateOne", () => ({ matchedCount: 1 }));
  t.mock.method(ImportCounter, "deleteOne", () => ({ deletedCount: 1 }));
  t.mock.method(Flashcard, "find", () => ({
    select() { return this; }, maxTimeMS() { return this; }, lean: () => ({ cursor: () => [] }),
  }));
  const inserts = t.mock.method(Flashcard, "insertMany", () => { throw new Error("unexpected permanent write"); });
  const excerpt = "The SI unit of force is the newton.";
  const file = docx(paragraph(excerpt) + Array.from({ length: 650 }, (_, i) => paragraph("Section " + i + " contains information about forces.")).join(""));
  const stages: string[] = [];
  const key = { _id: "test", userId: "user", subjectId: "subject", topicId: "topic" };
  const result = await generate(key, file, "study.docx", "application/octet-stream", maxLimits, "UTC",
    AbortSignal.timeout(15000), stage => stages.push(stage), {
      async generate(passages) {
        assert.equal(passages[0].text, excerpt);
        const candidate = { ref: passages[0].ref, question: "Which SI unit measures force?", answers: ["newton"], excerpt };
        return { tokens: 500, content: JSON.stringify({ cards: [candidate, candidate, { ...candidate, ref: -1 }] }) };
      },
    });
  assert.deepEqual(stages, ["extracting", "generating", "validating"]);
  assert.equal(result.cards[0].source, "Paragraph 1");
  assert.equal(result.duplicates, 1);
  assert.equal(result.skipped, 1);
  assert.match(result.warnings.join(" "), /omitted from Paragraph/);
  assert.ok(file.every(byte => !byte));
  assert.equal(inserts.mock.callCount(), 0);
});

test("DOCX keeps headings and paragraph references including table text", async () => {
  const result = await extract(docx('<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Motion</w:t></w:r></w:p>' +
    "<w:tbl><w:tr><w:tc>" + paragraph("Acceleration &amp; speed") + "</w:tc></w:tr></w:tbl>"));
  assert.deepEqual(result.segments[1], { source: "Motion · Paragraph 2", text: "Acceleration & speed" });
  await assert.rejects(extract(docx("")), /meaningful text/);
  await assert.rejects(extract(docx("", { "word/media/image.png": "data" })), /OCR/);
});

test("DOCX preserves related list and table text with paragraph ranges", async () => {
  const item = (text: string) => paragraph(text).replace("<w:p>", "<w:p><w:pPr><w:numPr/></w:pPr>");
  const file = docx(paragraph("States:") + item("Solid") + item("Liquid") +
    "<w:tbl><w:tr><w:tc>" + paragraph("SI unit") + "</w:tc><w:tc>" + paragraph("Newton") + "</w:tc></w:tr></w:tbl>");
  assert.deepEqual((await extract(file)).segments, [
    { source: "Paragraphs 1–3", text: "States:\nSolid\nLiquid" },
    { source: "Paragraphs 4–5", text: "SI unit | Newton" },
  ]);
  const controller = new AbortController();
  const cancelled = extractDocument(file, "x.docx", "application/octet-stream", limits, controller.signal);
  controller.abort();
  await assert.rejects(cancelled, /interrupted/);
});

test("PPTX follows slide relationships and warns about missing content", async () => {
  const result = await extract(pptx(), "lecture.pptx");
  assert.deepEqual(result.segments, [{ source: "Slide 1", text: "Second physical slide appears first." }]);
  assert.match(result.warnings.join(" "), /Slide 2/);
  assert.match(result.warnings.join(" "), /Images/);
  await assert.rejects(extract(pptx(), "lecture.pptx", "application/octet-stream", { slides: 1 }), /slide limit/);
});

test("rejects mismatched types, oversized, corrupt and encrypted input", async () => {
  const file = docx(paragraph("Example"));
  await assert.rejects(extract(file, "x.doc"), /Choose a PDF/);
  await assert.rejects(extract(file, "x.docx", "application/pdf"), /declared file type/);
  await assert.rejects(extract(file, "x.pdf"), /signature/);
  await assert.rejects(extract(file, "x.pptx"), /damaged/);
  await assert.rejects(extract(Buffer.alloc(4_000_001)), /upload limit/);
  await assert.rejects(extract(Buffer.from("d0cf11e0a1b11ae1", "hex")), /encrypted/);
  await assert.rejects(extract(file.subarray(0, 64)), /damaged/);
  await assert.rejects(extract(docx("<w:t>unclosed")), /damaged/);
});

test("archive and XML controls reject unsafe or excessive input", async () => {
  const body = paragraph("Some text");
  await assert.rejects(extract(docx(body, { "../escape.xml": "invalid" })), /damaged/);
  await assert.rejects(extract(docx(body, { "word/vbaProject.bin": "code" })), /active/);
  await assert.rejects(extract(docx(body, { "word/_rels/document.xml.rels":
    '<Relationships><Relationship Id="a" Type="image" TargetMode="External" Target="https://example.invalid/"/></Relationships>' })), /linked/);
  await assert.rejects(extract(docx(body, { "extra.xml": '<!DOCTYPE a [<!ENTITY x SYSTEM "file:///private">]><a>&x;</a>' })), /active/);
  await assert.rejects(extract(docx("<w:r>".repeat(70) + "</w:r>".repeat(70))), /limits/);
  await assert.rejects(extract(docx(body, { "big.xml": "x".repeat(300_000) })), /limits/);
  await assert.rejects(extract(docx(body, Object.fromEntries(Array.from({ length: 1024 }, (_, i) => [i, ""])))), /limits/);
});
