import { revalidatePath } from "next/cache";
import { privateJson } from "@/lib/auth/admin-http";
import { getMobileUser } from "@/lib/auth/mobile-session";
import { checkAuthRateLimit } from "@/lib/auth/rate-limit";
import { boundedBytes } from "@/lib/smart-import/bytes";
import { ImportError, publicError } from "@/lib/smart-import/errors";
import { cancel, expired, requireDestination } from "@/lib/smart-import/jobs";
import { preparePaste } from "@/lib/smart-import/paste";
import { save } from "@/lib/smart-import/save";

export const runtime = "nodejs";

type Context = { params: Promise<{ subjectId: string; topicId: string }> };

/**
 * Paste & Import for the mobile app: the same server logic, limits and ownership checks as the web route.
 * The Bearer token is the only accepted credential (cookies are ignored), so no browser origin is required.
 */
async function handle(request: Request, context: Context) {
  try {
    const user = await getMobileUser(request);
    if (!user) throw new ImportError("Your session ended. Sign in again before continuing.", 401);
    const { subjectId, topicId } = await context.params;
    const params = new URL(request.url).searchParams;
    const job = params.get("job") ?? "";
    if (![subjectId, topicId].every(id => /^[a-f\d]{24}$/i.test(id)) ||
      !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(job)) throw expired();
    const userId = String(user._id);
    const key = { _id: userId + ":" + job.toLowerCase(), userId, subjectId: subjectId.toLowerCase(), topicId: topicId.toLowerCase() };
    const action = params.get("action");
    const pasting = request.method === "POST" && action === "paste";
    if (!await checkAuthRateLimit(pasting ? "import-paste" : "import-draft", userId, pasting ? 8 : 90, 60000)) {
      throw new ImportError("Too many import requests. Wait one minute and retry.", 429);
    }
    await requireDestination(key);
    if (request.method === "DELETE") {
      await cancel(key);
      return privateJson({ ok: true });
    }

    if ((!pasting && action !== "save") || request.headers.get("content-type")?.split(";")[0] !== "application/json") {
      throw new ImportError("Invalid draft request.");
    }
    const bytes = await boundedBytes(request, 3_800_000, AbortSignal.timeout(15000));
    let body: unknown;
    try { body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
    catch { throw new ImportError("Invalid import request. Check your draft and retry."); }
    finally { bytes.fill(0); }
    if (pasting) return privateJson({ review: await preparePaste(key, body) });
    const result = await save(key, body && typeof body === "object" && "cards" in body ? body.cards : null);
    if (result.saved) {
      try {
        for (const path of ["/subjects", "/subjects/" + subjectId, "/subjects/" + subjectId + "/topics/" + topicId,
          "/dashboard", "/progress", "/review", "/review/setup", "/badges"]) revalidatePath(path);
      } catch { console.warn("Cards were saved, but cache revalidation failed."); }
    }
    return privateJson({ result });
  } catch (cause) {
    const { status, message } = publicError(cause);
    return privateJson({ error: message }, status);
  }
}

export { handle as POST, handle as DELETE };
