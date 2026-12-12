import "server-only";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { ImportError } from "../errors";

type Limits = { fileMB: number; pages: number; slides: number };
type DocumentText = { segments: { source: string; text: string }[]; warnings: string[] };
const mimeTypes = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
const resourceError = "The document is too complex to process safely. Try a smaller section.";

function documentType(bytes: Buffer, filename: string, mime: string) {
  const ext = /\.(pdf|docx|pptx)$/i.exec(filename)?.[1].toLowerCase() as keyof typeof mimeTypes | undefined;
  if (!ext || filename.length > 255 || /[/\\\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(filename)) {
    throw new ImportError("Choose a PDF, DOCX or PPTX with a valid filename.");
  }
  if (![mimeTypes[ext], "application/octet-stream"].includes(mime.toLowerCase())) {
    throw new ImportError("The declared file type does not match the extension. Export a new copy.");
  }
  if (ext !== "pdf" && bytes.subarray(0, 8).toString("hex") === "d0cf11e0a1b11ae1") {
    throw new ImportError("This Office file is encrypted or uses a legacy format. Save an unprotected DOCX or PPTX.");
  }
  if (ext === "pdf" ? !/^%PDF-\d\.\d/.test(bytes.subarray(0, 8).toString("latin1")) : bytes.subarray(0, 4).toString("hex") !== "504b0304") {
    throw new ImportError("The file signature is invalid. Choose a supported, undamaged document.");
  }
  return ext;
}

export async function extractDocument(bytes: Buffer, filename: string, mime: string, limits: Limits, signal?: AbortSignal): Promise<DocumentText> {
  const cancelled = new ImportError("Reading this document was interrupted. Start the import again.", 409);
  if (signal?.aborted) throw cancelled;
  if (!bytes.length) throw new ImportError("The file is empty. Choose another document.");
  if (bytes.length > Math.min(4, limits.fileMB) * 1_000_000) throw new ImportError("This file exceeds the upload limit.", 413);
  const ext = documentType(bytes, filename, mime);
  const worker = new Worker(join(process.cwd(), "lib/smart-import/extraction/worker.mjs"), {
    workerData: { bytes: Uint8Array.from(bytes), ext, limits },
    execArgv: [], env: {}, stdout: true, stderr: true,
    resourceLimits: { maxOldGenerationSizeMb: 128, maxYoungGenerationSizeMb: 16, stackSizeMb: 4 },
  });
  // Library warnings can contain document text or paths. Never pipe them to server logs.
  worker.stdout.resume();
  worker.stderr.resume();
  const rss = process.memoryUsage.rss();
  let timeout: NodeJS.Timeout | undefined;
  let memory: NodeJS.Timeout | undefined;
  let onAbort: (() => void) | undefined;
  try {
    return await new Promise<DocumentText>((resolve, reject) => {
      onAbort = () => reject(cancelled);
      signal?.addEventListener("abort", onAbort, { once: true });
      const stop = () => reject(new ImportError(resourceError, 413));
      timeout = setTimeout(() => reject(new ImportError("Reading this document timed out. Try a smaller file.", 408)), 10_000);
      // V8 heap limits exclude external buffers. Also stop on excessive process growth.
      memory = setInterval(() => { if (process.memoryUsage.rss() - rss > 256 * 1024 ** 2) stop(); }, 50);
      worker.once("error", stop);
      worker.once("exit", stop);
      worker.once("message", (result: DocumentText | { error: string }) => {
        if ("error" in result) reject(new ImportError(result.error));
        else resolve(result);
      });
    });
  } finally {
    if (onAbort) signal?.removeEventListener("abort", onAbort);
    clearTimeout(timeout);
    clearInterval(memory);
    await worker.terminate();
  }
}
