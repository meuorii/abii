import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { ClientSession, Types } from "mongoose";
import { withRequiredTransaction } from "@/lib/mongodb-transaction";
import { Flashcard } from "@/models/Flashcard";
import { QuizSession } from "@/models/QuizSession";
import { ReviewRecord } from "@/models/ReviewRecord";
import { Subject } from "@/models/Subject";
import { Topic } from "@/models/Topic";

export type BulkDeleteScope = { userId: string; subjectId: string; topicId?: string };

export class BulkDeleteError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

const lifetime = 5 * 60_000;
const batchSize = 500;
function stale() {
  return new BulkDeleteError(409, "This confirmation expired or the flashcards changed. Review the current count and confirm again.");
}

async function snapshot(scope: BulkDeleteScope, expiresAt: number, session?: ClientSession) {
  const { userId, subjectId, topicId } = scope;
  const parent = { _id: subjectId, userId };
  if (session) {
    // Same parent write lock used by flashcard creation, imports and topic transfers.
    const lock = await Subject.updateOne(parent, { $inc: { topicRevision: 1 } }, { session, timestamps: false });
    if (!lock.matchedCount) throw new BulkDeleteError(404, "This subject was not found.");
  }
  const subjectQuery = Subject.findOne(parent).select("name");
  if (session) subjectQuery.session(session);
  const subject = await subjectQuery.lean();
  if (!subject) throw new BulkDeleteError(404, "This subject was not found.");

  let topicName: string | null = null;
  if (topicId) {
    const topicQuery = Topic.findOne({ _id: topicId, subjectId, userId }).select("name");
    if (session) topicQuery.session(session);
    const topic = await topicQuery.lean();
    if (!topic) throw new BulkDeleteError(404, "This topic was not found in the subject.");
    topicName = topic.name;
  }

  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("Bulk delete signing is unavailable.");
  const digest = createHmac("sha256", secret)
    .update(JSON.stringify(["flashcard-bulk-delete:v1", userId, subjectId, topicId ?? null, subject.name, topicName, expiresAt]));
  const query = Flashcard.find(scope).select("_id topicId flashcardType question answer hint updatedAt").sort({ _id: 1 }).maxTimeMS(8000);
  if (session) query.session(session);
  const ids: Types.ObjectId[] = [];
  let count = 0;
  const cursor = query.lean().cursor({ batchSize });
  try {
    for await (const card of cursor) {
      digest.update(JSON.stringify([card._id, card.topicId, card.flashcardType, card.question, card.answer, card.hint, card.updatedAt]));
      if (session) ids.push(card._id);
      count++;
    }
  } finally {
    // A cursor cleanup failure must not hide a transaction error the driver can retry.
    await cursor.close().catch(() => undefined);
  }
  return { ids, subjectName: subject.name, topicName, count, digest: digest.digest("hex") };
}

export async function previewBulkDelete(scope: BulkDeleteScope) {
  const expiresAt = Date.now() + lifetime;
  const { subjectName, topicName, count, digest } = await snapshot(scope, expiresAt);
  return { subjectName, topicName, count, expiresAt, confirmation: `${expiresAt}.${digest}` };
}

export async function deleteBulkFlashcards(scope: BulkDeleteScope, confirmation: string) {
  const token = /^(\d{13})\.([a-f0-9]{64})$/.exec(confirmation);
  const expiresAt = Number(token?.[1]);
  if (!token || expiresAt <= Date.now() || expiresAt > Date.now() + lifetime) throw stale();
  return withRequiredTransaction(async session => {
    const target = await snapshot(scope, expiresAt, session);
    if (expiresAt <= Date.now() || !target.count ||
        !timingSafeEqual(Buffer.from(target.digest, "hex"), Buffer.from(token[2], "hex"))) throw stale();

    for (let start = 0; start < target.ids.length; start += batchSize) {
      const flashcardId = { $in: target.ids.slice(start, start + batchSize) };
      const removed = await Flashcard.deleteMany({ ...scope, _id: flashcardId }, { session });
      if (removed.deletedCount !== flashcardId.$in.length) throw stale();
      await ReviewRecord.deleteMany({ userId: scope.userId, flashcardId }, { session });
      await QuizSession.deleteMany({ userId: scope.userId, status: "active", "questions.flashcardId": flashcardId }, { session });
    }
    return target.count;
  }, { timeoutMS: 25000 });
}
