import { posix } from "node:path";
import { crc32 } from "node:zlib";
import { SaxesParser } from "saxes";
import yauzl from "yauzl";

// No parts are written to disk. Bound both central directory claims and actual inflation.
async function readArchive(bytes, guard) {
  const { refuse, protectedFile, unsafe, tooLarge, damaged } = guard;
  const zip = await yauzl.fromBufferPromise(bytes, { strictFileNames: true, validateEntrySizes: true });
  if (zip.entryCount > 1024) refuse(tooLarge);
  const names = new Set();
  const parts = new Map();
  let expanded = 0;
  for await (const entry of zip.eachEntry()) {
    const name = entry.fileName;
    if (entry.isEncrypted()) refuse(protectedFile);
    if (!name || name.length > 512 || names.has(name.toLowerCase()) ||
        /[\p{Cc}:\\]|(?:^|\/)\.{1,2}\/|%2e|%2f|%5c|\/\//iu.test(name) ||
        ((entry.externalFileAttributes >>> 16) & 0xf000) === 0xa000) refuse(damaged);
    names.add(name.toLowerCase());
    if (/(?:^|\/)(?:embeddings|activex|customUI)\/|vbaProject|\.(?:exe|dll|vbs|js|bin|bat|cmd|ps1|zip|html?|mht)$/i.test(name)) refuse(unsafe);
    expanded += entry.uncompressedSize;
    if (expanded > 24_000_000 || entry.uncompressedSize > 8_000_000 ||
        entry.uncompressedSize > 300 * Math.max(1, entry.compressedSize)) refuse(tooLarge);
    const local = await zip.readLocalFileHeaderPromise(entry);
    if (!local.fileName.equals(entry.fileNameRaw) || local.compressionMethod !== entry.compressionMethod ||
        local.generalPurposeBitFlag !== entry.generalPurposeBitFlag) refuse(damaged);
    const xml = /\.(?:xml|rels)$/i.test(name);
    const stream = await zip.openReadStreamPromise(entry);
    const chunks = [];
    let size = 0, checksum = 0;
    for await (const chunk of stream) {
      size += chunk.length;
      if (size > entry.uncompressedSize) refuse(tooLarge);
      checksum = crc32(chunk, checksum);
      if (xml) chunks.push(chunk);
    }
    if (checksum !== entry.crc32 || size !== entry.uncompressedSize) refuse(damaged);
    if (xml) parts.set(name, new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  }
  return { names, parts };
}

function attribute(node, name, prefix = "") {
  return Object.values(node.attributes).find(a => a.local === name && (!prefix || a.prefix === prefix))?.value;
}

function parsePart(xml, budget, guard, handlers = {}) {
  const { refuse, tooLarge, unsafe } = guard;
  const parser = new SaxesParser({ xmlns: true });
  let depth = 0;
  parser.on("doctype", () => refuse(unsafe));
  parser.on("opentag", node => {
    const count = Object.keys(node.attributes).length;
    budget.nodes -= count + 1;
    if (++depth > 64 || count > 128 || budget.nodes < 0) refuse(tooLarge);
    handlers.open?.(node, depth);
  });
  parser.on("closetag", node => { handlers.close?.(node); depth--; });
  if (handlers.text) {
    parser.on("text", handlers.text);
    parser.on("cdata", handlers.text);
  }
  parser.write(xml).close();
}

// Resolve only package-local names. External hyperlinks contribute their visible labels only.
function relationships(path, xml, budget, guard) {
  const { refuse, unsafe, damaged, warnings } = guard;
  const targets = new Map();
  parsePart(xml, budget, guard, { open(node, depth) {
    if (depth === 1) {
      if (node.local !== "Relationships") refuse(damaged);
      return;
    }
    const id = attribute(node, "Id"), type = attribute(node, "Type"), target = attribute(node, "Target");
    if (depth !== 2 || node.local !== "Relationship" || !id || !type || !target || targets.has(id)) refuse(damaged);
    if (/vbaProject|oleObject|activeX|attachedTemplate|aFChunk|externalLink/i.test(type)) refuse(unsafe);
    if (attribute(node, "TargetMode") === "External") {
      if (!type.endsWith("/hyperlink") || !/^(?:https?:|mailto:|#)/i.test(target)) refuse(unsafe);
      warnings.add("Linked resources were not opened.");
      return;
    }
    const name = target.startsWith("/") ? target.slice(1) : posix.join(posix.dirname(posix.dirname(path)), target);
    if (/^(?:\/|\.\.\/)|(?:^|\/)\.\.(?:\/|$)|[:\\]|%2e|%2f|%5c/i.test(name)) refuse(unsafe);
    targets.set(id, { name, type });
  } });
  return targets;
}

function paragraphs(xml, word, budget, guard, emit) {
  const { refuse, damaged, tooLarge, warnings } = guard;
  let collecting = false, paragraph = "", heading = false, number = 0;
  let row = 0, rowCounter = 0, listed = false;
  const family = word ? "wordprocessingml" : "drawingml";
  function main(node) {
    return node.uri.endsWith("/" + family + "/2006/main") || node.uri.endsWith("/ooxml/" + family + "/main");
  }
  parsePart(xml, budget, guard, {
    open(node, depth) {
      if (depth === 1 && (node.local !== (word ? "document" : "sld") ||
          !(word ? main(node) : /\/presentationml\/(?:2006\/)?main$/.test(node.uri)))) refuse(damaged);
      if (word && ["drawing", "object", "pict", "oMath"].includes(node.local)) warnings.add("Drawings and embedded equations may be incomplete.");
      if (!main(node)) return;
      if (node.local === "tr") row = ++rowCounter;
      if (node.local === "p") {
        if (++number > 10_000) refuse(tooLarge);
        heading = false;
        listed = false;
        paragraph = "";
      }
      if (node.local === "numPr") listed = true;
      if (node.local === "pStyle" && /^list/i.test(attribute(node, "val") ?? "")) listed = true;
      if (node.local === "pStyle") heading = /^(?:heading|title|subtitle)/i.test(attribute(node, "val") ?? "");
      if (node.local === "t") collecting = true;
      if (node.local === "tab" || node.local === "br") paragraph += " ";
    },
    text(value) {
      if (collecting) paragraph += value;
      if (paragraph.length > 160_000) refuse(tooLarge);
    },
    close(node) {
      if (!main(node)) return;
      if (node.local === "tr") row = 0;
      if (node.local === "t") collecting = false;
      if (node.local === "p") emit(paragraph.trim(), number, heading, row, listed);
    },
  });
}

// Keep terms beside definitions and list items together so a single passage
// can support an entire answer. Number references follow the source paragraphs.
function wordText(xml, budget, guard) {
  let section = "", pending;
  function flush() {
    if (!pending) return;
    const { text, start, end } = pending;
    const range = start === end ? "Paragraph " + start : "Paragraphs " + start + "–" + end;
    guard.add((section ? section + " · " : "") + range, text);
  }
  paragraphs(xml, true, budget, guard, (text, number, heading, row, listed) => {
    if (!text) return;
    if (pending && !heading && pending.text.length + text.length < 2000 &&
        ((row && pending.row === row) || (!row && !pending.row && listed && (pending.listed || pending.text.endsWith(":"))))) {
      pending.text += (row ? " | " : "\n") + text;
      pending.end = number;
      pending.listed = listed;
      return;
    }
    flush();
    if (heading) section = text.slice(0, 100);
    pending = { text, start: number, end: number, row, listed };
  });
  flush();
}

export async function officeText(bytes, ext, limits, guard) {
  const { add, refuse, warnings, damaged, unsafe, tooLarge } = guard;
  const { names, parts } = await readArchive(bytes, guard);
  const word = ext === "docx";
  const main = word ? "word/document.xml" : "ppt/presentation.xml";
  const type = word ? "wordprocessingml.document" : "presentationml.presentation";
  const budget = { nodes: 350_000 };
  const slidePath = /^ppt\/slides\/slide\d+\.xml$/;
  let valid = false, slides = 0, graphics = false;
  const rels = new Map();
  for (const name of names) {
    if (/\/(?:media|diagrams|charts)\//.test(name)) graphics = true;
    if (/^ppt\/notesslides\/notesslide\d+\.xml$|^word\/(?:footnotes|endnotes|header\d+|footer\d+)\.xml$/.test(name)) {
      warnings.add("Notes, headers and footers outside the main content were skipped.");
    }
  }
  for (const [path, xml] of parts) {
    if (path === "[Content_Types].xml") {
      parsePart(xml, budget, guard, { open(node, depth) {
        if (depth === 1 && node.local !== "Types") refuse(damaged);
        const contentType = attribute(node, "ContentType");
        if (/macroEnabled|vbaProject|oleObject|activeX/i.test(contentType ?? "")) refuse(unsafe);
        if (node.local === "Override" && attribute(node, "PartName") === "/" + main) {
          valid = contentType === "application/vnd.openxmlformats-officedocument." + type + ".main+xml";
        }
      } });
    } else if (/\.rels$/i.test(path)) {
      rels.set(path, relationships(path, xml, budget, guard));
    } else if (!word && slidePath.test(path)) {
      if (++slides > Math.min(limits.slides, 100)) refuse("This presentation exceeds the slide limit. Upload a shorter section.");
    } else if (path !== main) parsePart(xml, budget, guard);
  }
  const root = rels.get("_rels/.rels");
  if (!valid || !parts.has(main) || !root || ![...root.values()].some(rel => rel.name === main && rel.type.endsWith("/officeDocument"))) {
    refuse(damaged);
  }
  if (word) {
    wordText(parts.get(main), budget, guard);
  } else {
    const order = new Set();
    parsePart(parts.get(main), budget, guard, { open(node, depth) {
      if (depth === 1 && node.local !== "presentation") refuse(damaged);
      if (node.local !== "sldId") return;
      const relation = rels.get("ppt/_rels/presentation.xml.rels")?.get(attribute(node, "id", "r"));
      if (!relation?.type.endsWith("/slide") || !slidePath.test(relation.name) || !parts.has(relation.name) || order.has(relation.name)) refuse(damaged);
      order.add(relation.name);
    } });
    if (order.size !== slides) refuse(damaged);
    let number = 0;
    for (const path of order) {
      number++;
      let text = "";
      paragraphs(parts.get(path), false, budget, guard, value => {
        if (value) text += value + "\n";
        if (text.length > 160_000) refuse(tooLarge);
      });
      if (text.trim()) add("Slide " + number, text);
      else warnings.add("Slide " + number + " had no readable text.");
    }
  }
  return graphics;
}
