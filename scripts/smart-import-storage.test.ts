import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import mongoose, { Types } from "mongoose";
import { SmartImport, type JobKey, type ImportJob } from "@/models/SmartImport";
import { Flashcard } from "@/models/Flashcard";
import { AchievementEvent } from "@/models/AchievementEvent";
import { Subject } from "@/models/Subject";
import { Topic } from "@/models/Topic";
import { readJob, requireDestination, status, cancel } from "@/lib/smart-import/jobs";
import type { DraftCard } from "@/lib/smart-import/contract";
import { save } from "@/lib/smart-import/save";
import { parsePaste } from "@/lib/smart-import/paste-parser";

const id = () => new Types.ObjectId().toHexString();
const key: JobKey = { _id: "job-1", userId: id(), subjectId: id(), topicId: id() };
const cards = ["A", "B", "C"].map((answer): DraftCard => ({
  id: id(), question: "What is " + answer + "?", answer, flashcardType: "standard",
  source: "Page 2", excerpt: "A B C", duplicate: null,
}));
const future = () => new Date(Date.now() + 60_000);
const review = { filename: "study.pdf", cards, generated: 3, skipped: 0, duplicates: 0, warnings: [], expiresAt: future().toISOString() };

test("only an owned subject, owned child and matching unexpired scoped draft may be read", async t => {
  t.mock.method(Subject, "exists", (query: { _id: string; userId: string }) => query.userId === key.userId && query._id === key.subjectId);
  t.mock.method(Topic, "exists", (query: JobKey) => query.userId === key.userId && query.subjectId === key.subjectId && query._id === key.topicId);
  const job: ImportJob = { ...key, createdAt: new Date(), deadline: future(), state: "review", expiresAt: future(), review };
  t.mock.method(SmartImport, "findOne", (query: JobKey & { expiresAt: { $gt: Date } }) => ({
    lean: () => Object.entries(key).every(([name, value]) => query[name as keyof JobKey] === value) &&
      job.expiresAt > query.expiresAt.$gt ? job : null,
  }));
  await requireDestination(key);
  assert.deepEqual(status(await readJob(key)), { review });
  for (const patch of [{ userId: id() }, { subjectId: id() }, { topicId: id() }]) {
    await assert.rejects(requireDestination({ ...key, ...patch }), /no longer available/);
    await assert.rejects(readJob({ ...key, ...patch }), /unavailable/);
  }
  job.expiresAt = new Date(0);
  await assert.rejects(readJob(key), /expired/);
  job.expiresAt = future();
  t.mock.method(SmartImport.collection, "updateOne", (_filter: object, change: { $set: Partial<ImportJob>; $unset: object }) => {
    assert.ok("review" in change.$unset);
    Object.assign(job, change.$set);
    return { matchedCount: 1 };
  });
  await cancel(key);
  await assert.rejects(readJob(key), /unavailable/);
  assert.throws(() => status({ ...job, state: "generating", deadline: new Date(0) }), /interrupted/);
});

function fakeStorage(t: TestContext, standalone: boolean) {
  const job: ImportJob = { ...key, createdAt: new Date(), deadline: future(), state: "review", expiresAt: future(), review };
  const records = new Map<string, DraftCard & { _id: string; createdAt: Date }>();
  const events = new Set<string>();
  const session = {
    withTransaction: (run: () => Promise<unknown>) => {
      if (standalone) throw new mongoose.mongo.MongoServerError({ message: "unsupported", code: 20 });
      return run();
    },
    endSession: () => undefined,
  };
  t.mock.method(mongoose, "startSession", () => session);
  t.mock.method(SmartImport, "findOne", () => ({ lean: () => ({ ...job }) }));
  t.mock.method(SmartImport, "findOneAndUpdate", (query: { $or: Partial<ImportJob>[] }, change: { $set: Partial<ImportJob> }) => ({
    lean() {
      if (job.state !== "review" && (job.writer || query.$or[1].approval !== job.approval)) return null;
      Object.assign(job, change.$set);
      return { ...job };
    },
  }));
  t.mock.method(SmartImport, "updateOne", (query: Partial<ImportJob>, change: { $set: Partial<ImportJob>; $unset: object }) => {
    assert.equal(query.writer, job.writer);
    Object.assign(job, change.$set);
    for (const field of Object.keys(change.$unset)) Reflect.deleteProperty(job, field);
    return { matchedCount: 1 };
  });
  t.mock.method(SmartImport, "exists", () => true);
  t.mock.method(Subject, "updateOne", () => ({ matchedCount: 1 }));
  for (const model of [Subject, Topic]) t.mock.method(model, "exists", () => ({ session() { return this; } }));
  t.mock.method(Flashcard, "find", (query: { _id?: { $in: string[] } }) => ({
    select() { return this; }, maxTimeMS() { return this; }, session() { return this; },
    lean() {
      if (query._id) return [...records.values()].filter(row => query._id!.$in.includes(row._id));
      return { cursor: () => [...records.values()] };
    },
  }));
  let first = true;
  t.mock.method(Flashcard, "insertMany", (rows: (DraftCard & { _id: string })[]) => {
    for (const row of rows) {
      assert.equal(records.has(row._id), false, "never re-insert a confirmed record");
      records.set(row._id, { ...row, createdAt: new Date() });
      if (first && standalone) { first = false; throw new Error("interrupted"); }
    }
    return [...records.values()].filter(row => rows.some(input => input._id === row._id));
  });
  t.mock.method(AchievementEvent, "insertMany", (rows: { idempotencyKey: string }[]) => rows.forEach(row => events.add(row.idempotencyKey)));
  t.mock.method(AchievementEvent, "bulkWrite", (rows: { updateOne: { filter: { idempotencyKey: string } } }[]) =>
    rows.forEach(row => events.add(row.updateOne.filter.idempotencyKey)));
  return { job, records, events };
}

test("concurrent approvals serialize, a manual creation before commit is skipped, and retries are idempotent", async t => {
  const { records, events, job } = fakeStorage(t, false);
  records.set("manual", { ...cards[0], _id: "manual", createdAt: new Date() });
  const approve = () => save(key, cards, async () => []);
  const calls = await Promise.allSettled([approve(), approve()]);
  assert.equal(calls.filter(x => x.status === "fulfilled").length, 1);
  assert.deepEqual(await approve(), { saved: 2, skipped: 1, failed: 0 });
  await assert.rejects(save(key, cards.slice(1), async () => []), /different approved/);
  assert.equal(records.size, 3);
  assert.equal(events.size, 2);
  assert.equal(job.review, undefined);
});

test("standalone ambiguity reconciles ids and accepts only the same approved payload on retry", async t => {
  const { records, events } = fakeStorage(t, true);
  const approve = () => save(key, cards, async () => []);
  assert.deepEqual(await approve(), { saved: 1, skipped: 0, failed: 2 });
  await assert.rejects(save(key, cards.slice(1), async () => []), /different approved/);
  assert.deepEqual(await approve(), { saved: 3, skipped: 0, failed: 0 });
  assert.deepEqual(await approve(), { saved: 3, skipped: 0, failed: 0 });
  assert.equal(records.size, 3);
  assert.equal(events.size, 3);
});

test("paste approval binds explicit Enumeration during partial and completed retries", async t => {
  const { records, events, job } = fakeStorage(t, true);
  const { cards: parsed, issues } = parsePaste("[ENUMERATION] Name the two entries.\tfirst; second\nWhich entry follows A?\tB");
  assert.deepEqual(issues, []);
  const selection = parsed.map(({ question, answer, flashcardType }, i) => ({ ...cards[i], question, answer, flashcardType }));
  job.review = { ...review, paste: true, cards: selection };
  const changed = [{ ...selection[0], flashcardType: "standard" }, selection[1]];
  const approve = () => save(key, selection, async () => []);
  const different = () => save(key, changed, async () => []);
  await assert.rejects(save(key, [{ ...selection[0], answer: "first" }]), { status: 400 });
  assert.equal(job.state, "review");
  assert.equal(records.size, 0);
  assert.deepEqual(await approve(), { saved: 1, skipped: 0, failed: 1 });
  assert.equal(records.get(cards[0].id)?.flashcardType, "items");
  await assert.rejects(different(), { status: 409 });
  assert.deepEqual(await approve(), { saved: 2, skipped: 0, failed: 0 });
  assert.equal(records.get(cards[0].id)?.answer, "first\nsecond");
  assert.equal(records.get(cards[1].id)?.flashcardType, "standard");
  assert.equal(job.review, undefined);
  await assert.rejects(different(), { status: 409 });
  assert.deepEqual(await approve(), { saved: 2, skipped: 0, failed: 0 });
  assert.equal(records.size, 2);
  assert.equal(events.size, 2);
});
