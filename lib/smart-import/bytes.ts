import "server-only";
import { ImportError } from "./errors";

export async function boundedBytes(message: Request | Response, max: number, signal: AbortSignal) {
  const reader = message.body?.getReader();
  if (!reader) throw new ImportError("No content received. Try again.");
  const buffer = Buffer.alloc(max);
  let length = 0;
  const stop = () => { void reader.cancel().catch(() => undefined); };
  signal.addEventListener("abort", stop, { once: true });
  try {
    if (Number(message.headers.get("content-length")) > max) throw new ImportError("The file exceeds the size limit.", 413);
    while (!signal.aborted) {
      const { done, value } = await reader.read();
      if (done && !signal.aborted) return buffer.subarray(0, length);
      if (!value) break;
      if (length + value.length > max) throw new ImportError("The file exceeds the size limit.", 413);
      buffer.set(value, length);
      length += value.length;
    }
    throw new ImportError("The transfer timed out or was interrupted. Try again.", 408);
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
}
