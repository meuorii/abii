import "server-only";
import { createHash, randomUUID } from "node:crypto";
import mongoose, { type ClientSession } from "mongoose";
import { evaluateAffectedBadges } from "@/lib/badges/service";
import { AchievementEvent } from "@/models/AchievementEvent";
import { Flashcard } from "@/models/Flashcard";
import { Subject } from "@/models/Subject";
import { SmartImport, type JobKey, type ImportJob } from "@/models/SmartImport";
import { checkDuplicates, scope, submitted } from "./cards";
import { fingerprint } from "./fingerprint";
import type { DraftCard, SaveResult } from "./contract";
import { ImportError } from "./errors";
import { expired, readJob, requireDestination } from "./jobs";
import { JOB_MS } from "./quota";

const conflict = () => new ImportError("This import has a save in progress or a different approved selection. Retry the original save.", 409);

// Keep the V1 file digest byte-for-byte. A paste receipt must also bind the
// selected type even after finish() removes the temporary review.
function approvalKey(input: unknown, paste = false) {
  if (!Array.isArray(input) || !input.length || input.length > 100) throw conflict();
  const digest = createHash("sha256").update(JSON.stringify(input.map(card => {
    if (typeof card?.id !== "string" || typeof card.question !== "string" || typeof card.answer !== "string") throw conflict();
    const fields = [card.id, card.question.trim(), card.answer.trim()];
    if ([card.hint, card.explanation].some(value => value != null && typeof value !== "string")) throw conflict();
    if (card.hint != null || card.explanation != null) fields.push(card.hint?.trim() ?? "", card.explanation?.trim() ?? "");
    if (card.choiceMode !== undefined || card.customDistractors !== undefined || card.supportedReviewTypes !== undefined) {
      fields.push(JSON.stringify([card.choiceMode, card.customDistractors, card.supportedReviewTypes]));
    }
    if (card.explanationMode !== undefined) fields.push("explanation:" + card.explanationMode);
    if (paste) {
      if (typeof card.flashcardType !== "string") throw conflict();
      fields.push(card.flashcardType);
    }
    return fields;
  }))).digest("hex");
  return paste ? "paste:" + digest : digest;
}

function documentFor(key: JobKey, card: DraftCard) {
  return {
    ...scope(key), _id: card.id, question: card.question, answer: card.answer,
    hint: card.hint, explanation: card.explanation, explanationMode: card.explanationMode,
    choiceMode: card.choiceMode, customDistractors: card.customDistractors, supportedReviewTypes: card.supportedReviewTypes,
    flashcardType: card.flashcardType, importFingerprint: fingerprint(card),
  };
}

function eventFor(key: JobKey, card: { _id: unknown; createdAt: Date }) {
  return { userId: new mongoose.Types.ObjectId(key.userId), subjectId: new mongoose.Types.ObjectId(key.subjectId), occurredAt: card.createdAt,
    kind: "flashcard-created" as const, idempotencyKey: "flashcard-created:" + String(card._id) };
}

async function finish(key: JobKey, writer: string, result: SaveResult, session?: ClientSession) {
  const done = await SmartImport.updateOne({ ...key, state: "saving", writer, expiresAt: { $gt: new Date() } }, {
    $set: { result, state: "complete" }, $unset: { writer: 1, review: 1, savedIds: 1, skippedIds: 1 },
  }, { session });
  if (!done.matchedCount) throw conflict();
  return result;
}

/** Same serialization point as manual creation, topic transfer and deletion. */
async function transaction(key: JobKey, cards: DraftCard[], writer: string) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      const parent = await Subject.updateOne({ _id: key.subjectId, userId: key.userId },
        { $inc: { topicRevision: 1 } }, { session, timestamps: false });
      if (!parent.matchedCount) throw expired();
      await requireDestination(key, session);
      const checked = await checkDuplicates(key, cards, session);
      const eligible = checked.filter(card => card.duplicate !== "exact");
      if (eligible.length) {
        const saved = await Flashcard.insertMany(eligible.map(card => documentFor(key, card)), { session });
        await AchievementEvent.insertMany(saved.map(card => eventFor(key, card)), { session });
      }
      return finish(key, writer, { saved: eligible.length, skipped: checked.length - eligible.length, failed: 0 }, session);
    }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" }, maxCommitTimeMS: 10000 });
  } finally { await session.endSession(); }
}

export function reconcile(cards: DraftCard[], saved: Set<string>, skipped: Set<string>) {
  const result = { saved: 0, skipped: 0, failed: 0 };
  for (const { id } of cards) {
    if (saved.has(id)) result.saved++;
    else if (skipped.has(id)) result.skipped++;
    else result.failed++;
  }
  return result;
}

/** Non-transaction deployments only. Stable server-issued ObjectIds survive an
 * ambiguous insert. Never infer success from an unordered bulk write error. */
async function recoverableSave(key: JobKey, job: ImportJob, cards: DraftCard[], writer: string) {
  const saved = new Set(job.savedIds);
  const skipped = new Set(job.skippedIds);
  const unresolved = cards.filter(card => !saved.has(card.id) && !skipped.has(card.id));
  const fetchConfirmed = () => Flashcard.find({ ...scope(key), _id: { $in: unresolved.map(card => card.id) } })
    .select("_id createdAt").lean();
  const confirmed = await fetchConfirmed();
  const existing = new Set(confirmed.map(row => String(row._id)));
  const pending = unresolved.filter(card => !existing.has(card.id));
  const checked = await checkDuplicates(key, pending);
  const inserts = checked.filter(card => card.duplicate !== "exact");
  for (const card of checked) if (card.duplicate === "exact") skipped.add(card.id);
  await requireDestination(key);
  if (!await SmartImport.exists({ ...key, writer, expiresAt: { $gt: new Date() }, deadline: { $gt: new Date() } })) throw expired();
  if (inserts.length) {
    try {
      const options = { ordered: false, writeConcern: { w: "majority" as const } };
      await Flashcard.insertMany(inserts.map(card => documentFor(key, card)), options);
    } catch {
      // Re-read our ids even for network or duplicate-key failures.
    }
  }
  const persisted = await fetchConfirmed();
  if (persisted.length) {
    await AchievementEvent.bulkWrite(persisted.map(row => {
      const event = eventFor(key, row);
      return { updateOne: { filter: { userId: event.userId, idempotencyKey: event.idempotencyKey },
        update: { $setOnInsert: event }, upsert: true } };
    }));
    for (const row of persisted) saved.add(String(row._id));
  }
  const result = reconcile(cards, saved, skipped);
  if (!result.failed) return finish(key, writer, result);
  const progress = await SmartImport.updateOne({ ...key, writer }, {
    $set: { savedIds: [...saved], skippedIds: [...skipped], result, deadline: new Date() }, $unset: { writer: 1 },
  });
  if (!progress.matchedCount) throw conflict();
  return result;
}

export async function save(key: JobKey, input: unknown, evaluate = evaluateAffectedBadges) {
  const job = await readJob(key);
  if (job.state === "complete" && job.result) {
    // No content is retained after success. Never execute another write for this key.
    if (job.approval !== approvalKey(input, job.approval?.startsWith("paste:"))) throw conflict();
    return job.result;
  }
  if (!job.review || !["review", "saving"].includes(job.state)) throw expired();
  const cards = submitted(job.review.cards, input, job.review.paste);
  const approval = approvalKey(input, job.review.paste);
  const writer = randomUUID();
  const claimed = await SmartImport.findOneAndUpdate({ ...key, expiresAt: { $gt: new Date() },
    $or: [{ state: "review" }, { state: "saving", approval, deadline: { $lte: new Date() } }],
  }, { $set: { approval, writer, state: "saving", deadline: new Date(Date.now() + JOB_MS) } }, { new: true }).lean();
  if (!claimed) throw conflict();

  let result: SaveResult;
  try {
    try {
      if (claimed.result) result = await recoverableSave(key, claimed, cards, writer);
      else result = await transaction(key, cards, writer);
    } catch (error) {
      if (!(error instanceof mongoose.mongo.MongoServerError) || ![20, 303].includes(Number(error.code))) throw error;
      result = await recoverableSave(key, claimed, cards, writer);
    }
  } catch (error) {
    // Keep the original selection locked across ambiguous writes.
    await SmartImport.updateOne({ ...key, state: "saving", writer }, { $set: { deadline: new Date() }, $unset: { writer: 1 } });
    throw error;
  }
  if (result.saved) await evaluate(key.userId).catch(() => undefined);
  return result;
}
