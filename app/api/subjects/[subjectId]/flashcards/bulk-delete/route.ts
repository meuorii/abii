import { revalidatePath } from "next/cache";
import { privateJson, trustedAdminOrigin as trustedOrigin } from "@/lib/auth/admin-http";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb";
import { TransactionUnavailableError } from "@/lib/mongodb-transaction";
import { boundedBytes } from "@/lib/smart-import/bytes";
import { ImportError } from "@/lib/smart-import/errors";
import { BulkDeleteError, deleteBulkFlashcards, previewBulkDelete } from "@/lib/subjects/bulk-delete";

export const runtime = "nodejs";
export const maxDuration = 40;

type Context = { params: Promise<{ subjectId: string }> };
const objectId = /^[a-f\d]{24}$/i;

async function confirmation(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new BulkDeleteError(415, "Use a JSON confirmation.");
  }
  const bytes = await boundedBytes(request, 1024, AbortSignal.timeout(5000));
  try {
    const input = JSON.parse(bytes.toString("utf8"));
    if (input?.confirm === "DELETE" && typeof input.confirmation === "string" && Object.keys(input).length === 2) return input.confirmation as string;
  } catch { /* Return the same validation error for malformed confirmation. */ }
  throw new BulkDeleteError(400, "Type DELETE to confirm this flashcard deletion.");
}

async function handle(request: Request, { params }: Context) {
  try {
    const user = await getCurrentUser();
    if (!user) return privateJson({ error: "Sign in to manage your flashcards." }, 401);
    if (request.method === "DELETE" && !trustedOrigin(request)) {
      return privateJson({ error: "Reload Abii and try again." }, 403);
    }
    const { subjectId } = await params;
    const query = new URL(request.url).searchParams;
    const topics = query.getAll("topicId");
    if (!objectId.test(subjectId) || topics.length > 1 || (topics.length === 1 && !objectId.test(topics[0])) ||
        [...query.keys()].some(key => key !== "topicId")) {
      return privateJson({ error: "Choose a valid flashcard scope." }, 400);
    }
    const scope = { userId: String(user._id), subjectId: subjectId.toLowerCase(),
      ...(topics.length ? { topicId: topics[0].toLowerCase() } : {}) };
    await connectToDatabase();
    if (request.method === "GET") return privateJson(await previewBulkDelete(scope));
    const deleted = await deleteBulkFlashcards(scope, await confirmation(request));

    // Cache invalidation must never turn a confirmed commit into a retryable write error.
    try {
      for (const path of ["/subjects", `/subjects/${scope.subjectId}`, "/dashboard", "/review", "/review/setup", "/progress"]) revalidatePath(path);
      revalidatePath("/review/quiz/[sessionId]", "page");
      if (scope.topicId) revalidatePath(`/subjects/${scope.subjectId}/topics/${scope.topicId}`);
      else revalidatePath("/subjects/[subjectId]/topics/[topicId]", "page");
    } catch { console.warn("Bulk flashcard deletion committed, but cache revalidation failed."); }
    return privateJson({ deleted });
  } catch (error) {
    if (error instanceof BulkDeleteError || error instanceof ImportError) return privateJson({ error: error.message }, error.status);
    if (error instanceof TransactionUnavailableError) return privateJson({ error: error.message }, 503);
    return privateJson({ error: "Abii could not confirm the deletion. Refresh your flashcards before trying again." }, 503);
  }
}

export { handle as GET, handle as DELETE };
