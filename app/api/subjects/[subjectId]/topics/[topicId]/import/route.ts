import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { checkAuthRateLimit } from "@/lib/auth/rate-limit";
import { privateJson, trustedAdminOrigin as trustedOrigin } from "@/lib/auth/admin-http";
import { boundedBytes } from "@/lib/smart-import/bytes";
import { checkDuplicates, submitted } from "@/lib/smart-import/cards";
import { generationLimits } from "@/lib/smart-import/config";
import { ImportError, publicError } from "@/lib/smart-import/errors";
import { generate } from "@/lib/smart-import/generate";
import { begin, cancel, expired, fail, readJob, requireDestination, status } from "@/lib/smart-import/jobs";
import { preparePaste } from "@/lib/smart-import/paste";
import { save } from "@/lib/smart-import/save";
import { SmartImport, type JobKey } from "@/models/SmartImport";

export const runtime = "nodejs";
export const maxDuration = 120;

type Context = { params: Promise<{ subjectId: string; topicId: string }> };

async function upload(request: Request, key: JobKey, timezone?: string) {
  const limits = await generationLimits();
  if (request.headers.get("x-import-consent") !== "yes") throw new ImportError("Confirm document handling before generation.");
  let filename: string;
  try { filename = decodeURIComponent(request.headers.get("x-file-name") ?? ""); }
  catch { throw new ImportError("Choose a file with a valid name."); }
  const mime = request.headers.get("content-type")?.split(";")[0].trim() ?? "";
  const deadline = await begin(key);
  const abort = new AbortController();
  const signal = AbortSignal.any([request.signal, abort.signal, AbortSignal.timeout(Math.max(1, +deadline - Date.now()))]);
  let bytes: Buffer;
  try {
    bytes = await boundedBytes(request, limits.fileMB * 1_000_000, signal);
  } catch (error) {
    await fail(key, error);
    throw error;
  }

  const encoder = new TextEncoder();
  // All work belongs to this awaited response stream. No after-response worker.
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (data: object) => {
        if (!abort.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
      };
      try {
        const review = await generate(key, bytes, filename, mime, limits, timezone, signal, stage => send({ stage }), undefined, {
          exam: request.headers.get("x-generation-mode") === "exam",
          hints: request.headers.get("x-include-hints") !== "false",
          explanations: request.headers.get("x-include-explanations") !== "false",
        });
        send({ review });
      } catch (cause) {
        await fail(key, cause).catch(() => undefined);
        send({ error: publicError(cause).message });
      } finally {
        bytes.fill(0);
        if (!abort.signal.aborted) controller.close();
      }
    },
    cancel() { abort.abort(); },
  });
  return new Response(stream, { headers: {
    "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "private, no-store, no-transform",
    "X-Content-Type-Options": "nosniff",
  } });
}

async function handle(request: Request, context: Context) {
  try {
    if (request.method !== "GET" && !trustedOrigin(request)) throw new ImportError("Reload Abii and try again.", 403);
    const user = await getCurrentUser();
    if (!user) throw new ImportError("Your session ended. Sign in again before continuing.", 401);
    const { subjectId, topicId } = await context.params;
    const params = new URL(request.url).searchParams;
    const job = params.get("job") ?? "";
    if (![subjectId, topicId].every(id => /^[a-f\d]{24}$/i.test(id)) ||
      !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(job)) throw expired();
    const userId = String(user._id);
    const key = { _id: userId + ":" + job.toLowerCase(), userId, subjectId: subjectId.toLowerCase(), topicId: topicId.toLowerCase() };
    const action = params.get("action");
    const generating = request.method === "POST" && action === "generate";
    const pasting = request.method === "POST" && action === "paste";
    const scope = generating ? "import-upload" : pasting ? "import-paste" : "import-draft";
    if (!await checkAuthRateLimit(scope, userId, generating || pasting ? 8 : 90, 60000)) {
      throw new ImportError("Too many import requests. Wait one minute and retry.", 429);
    }
    await requireDestination(key);
    if (request.method === "GET") return privateJson(status(await readJob(key)));
    if (request.method === "DELETE") {
      await cancel(key);
      return privateJson({ ok: true });
    }
    if (generating) return await upload(request, key, user.settings?.studyTimezone);
    if ((!pasting && action !== "check" && action !== "save") || request.headers.get("content-type")?.split(";")[0] !== "application/json") {
      throw new ImportError("Invalid draft request.");
    }
    const bytes = await boundedBytes(request, 3_800_000, AbortSignal.timeout(15000));
    let body: unknown;
    try { body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
    catch { throw new ImportError("Invalid import request. Check your draft and retry."); }
    finally { bytes.fill(0); }
    if (pasting) return privateJson({ review: await preparePaste(key, body) });
    const input = body && typeof body === "object" && "cards" in body ? body.cards : null;
    if (action === "check") {
      const draft = await readJob(key);
      if (draft.state !== "review" || !draft.review) throw expired();
      const cards = await checkDuplicates(key, submitted(draft.review.cards, input, draft.review.paste, true));
      const updated = await SmartImport.updateOne({ ...key, state: "review", expiresAt: { $gt: new Date() } },
        { $set: { "review.cards": cards } });
      if (!updated.matchedCount) throw expired();
      return privateJson({ cards });
    }
    const result = await save(key, input);
    if (result.saved) {
      for (const path of ["/subjects", "/subjects/" + subjectId, "/subjects/" + subjectId + "/topics/" + topicId,
        "/dashboard", "/progress", "/review", "/review/setup", "/badges"]) revalidatePath(path);
    }
    return privateJson({ result });
  } catch (cause) {
    const { status, message } = publicError(cause);
    return privateJson({ error: message }, status);
  }
}

export { handle as GET, handle as POST, handle as DELETE };
