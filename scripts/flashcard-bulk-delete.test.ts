import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test, type TestContext } from "node:test";
import mongoose, { Types } from "mongoose";
import { Flashcard } from "@/models/Flashcard";
import { ReviewRecord } from "@/models/ReviewRecord";
import { QuizSession } from "@/models/QuizSession";
import { Subject } from "@/models/Subject";
import { Topic } from "@/models/Topic";
import { TransactionUnavailableError } from "@/lib/mongodb-transaction";
import { deleteBulkFlashcards, previewBulkDelete, type BulkDeleteScope } from "@/lib/subjects/bulk-delete";

const userId = "owner", subjectId = "subject", topicId = "topic";
const subjectScope = { userId, subjectId };
const topicScope = { ...subjectScope, topicId };
const makeCard = (n: number, scope: BulkDeleteScope, type = "standard") => ({
  _id: new Types.ObjectId(n.toString(16).padStart(24, "0")), ...scope,
  flashcardType: type, question: "Card " + n, answer: "Answer", updatedAt: new Date(0),
});

function fixture(t: TestContext, failure?: "cleanup" | "transaction") {
  const prior = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = "bulk-delete-test-fixture-key-only".repeat(2);
  t.after(() => {
    if (prior === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = prior;
  });
  const rows = Array.from({ length: 502 }, (_, i) => makeCard(i + 1, topicScope, i % 2 ? "items" : "standard"));
  rows.push(makeCard(503, { ...subjectScope, topicId: "sibling" }), makeCard(504, subjectScope),
    makeCard(505, { userId, subjectId: "other" }), makeCard(506, { userId: "other", subjectId, topicId }));
  let cards = [...rows];
  let reviews = rows.map(row => ({ userId: row.userId, flashcardId: row._id }));
  reviews.push({ userId: "other", flashcardId: rows[0]._id });
  let quizzes = [
    { id: "active affected", userId, status: "active", refs: [rows[0]._id, rows[504]._id] },
    { id: "completed affected", userId, status: "completed", refs: [rows[0]._id] },
    { id: "unrelated", userId, status: "active", refs: [rows[504]._id] },
    { id: "sibling topic", userId, status: "active", refs: [rows[502]._id] },
    { id: "other learner", userId: "other", status: "active", refs: [rows[0]._id] },
  ];
  let topicName = "Exact Topic";
  const writes: string[] = [];
  let ended = 0;
  const session = {
    async withTransaction(run: () => Promise<unknown>, options: object) {
      assert.match(JSON.stringify(options), /snapshot/);
      if (failure === "transaction") throw new mongoose.mongo.MongoServerError({ code: 20, message: "Unsupported" });
      const original = [cards, reviews, quizzes] as const;
      try { return await run(); }
      catch (error) { [cards, reviews, quizzes] = original; throw error; }
    },
    async endSession() { ended++; },
  };
  function query<T>(data: T) {
    return { select() { return this; }, session(actual: unknown) { assert.equal(actual, session); return this; }, lean: async () => data };
  }
  t.mock.method(mongoose, "startSession", async () => session);
  t.mock.method(Subject, "findOne", (filter: { _id: string; userId: string }) => query(
    filter.userId === userId && filter._id === subjectId ? { name: "Exact Subject" } : null));
  t.mock.method(Subject, "updateOne", (filter: { _id: string; userId: string }, op: unknown, options: { session: unknown }) => {
    assert.equal(options.session, session);
    assert.deepEqual(op, { $inc: { topicRevision: 1 } });
    return { matchedCount: Number(filter._id === subjectId && filter.userId === userId) };
  });
  t.mock.method(Topic, "findOne", (filter: { _id: string; userId: string; subjectId: string }) => query(
    filter._id === topicId && filter.userId === userId && filter.subjectId === subjectId ? { name: topicName } : null));

  function matches(row: typeof cards[number], scope: BulkDeleteScope) {
    return row.userId === scope.userId && row.subjectId === scope.subjectId && (!scope.topicId || row.topicId === scope.topicId);
  }
  t.mock.method(Flashcard, "find", (scope: BulkDeleteScope) => ({
    select() { return this; }, sort() { return this; }, maxTimeMS() { return this; },
    session(actual: unknown) { assert.equal(actual, session); return this; },
    lean() { return this; },
    cursor() {
      return { async *[Symbol.asyncIterator]() { yield* cards.filter(row => matches(row, scope)); }, async close() {} };
    },
  }));
  type IdSet = { $in: Types.ObjectId[] };
  t.mock.method(Flashcard, "deleteMany", (scope: BulkDeleteScope & { _id: IdSet }, options: { session: unknown }) => {
    assert.equal(options.session, session);
    assert.ok(scope._id.$in.length <= 500);
    const before = cards.length;
    cards = cards.filter(row => !(matches(row, scope) && scope._id.$in.includes(row._id)));
    writes.push("cards");
    return { deletedCount: before - cards.length };
  });
  t.mock.method(ReviewRecord, "deleteMany", (scope: { userId: string; flashcardId: IdSet }, options: { session: unknown }) => {
    assert.equal(options.session, session);
    reviews = reviews.filter(row => row.userId !== scope.userId || !scope.flashcardId.$in.includes(row.flashcardId));
    writes.push("reviews");
    if (failure === "cleanup") throw new Error("cleanup failed");
  });
  t.mock.method(QuizSession, "deleteMany", (scope: { userId: string; status: string; "questions.flashcardId": IdSet }, options: { session: unknown }) => {
    assert.equal(options.session, session);
    assert.equal(scope.status, "active");
    quizzes = quizzes.filter(quiz => quiz.userId !== scope.userId || quiz.status !== scope.status ||
      !quiz.refs.some(id => scope["questions.flashcardId"].$in.includes(id)));
    writes.push("quizzes");
  });
  return {
    get cards() { return cards; }, get reviews() { return reviews; }, get quizzes() { return quizzes; }, get ended() { return ended; },
    writes, rename: () => { topicName = "Renamed Topic"; },
    swap: () => { cards = [makeCard(999, topicScope), ...cards.slice(1)]; },
  };
}

test("topic approval deletes both types across all pages with scoped review and active session cleanup", async t => {
  const state = fixture(t);
  const preview = await previewBulkDelete(topicScope);
  assert.deepEqual([preview.subjectName, preview.topicName, preview.count], ["Exact Subject", "Exact Topic", 502]);
  assert.equal(await deleteBulkFlashcards(topicScope, preview.confirmation), 502);
  assert.deepEqual(state.cards.map(card => card.question), ["Card 503", "Card 504", "Card 505", "Card 506"]);
  assert.deepEqual(state.quizzes.map(quiz => quiz.id), ["completed affected", "unrelated", "sibling topic", "other learner"]);
  assert.equal(state.reviews.length, 5);
  assert.deepEqual(state.writes, ["cards", "reviews", "quizzes", "cards", "reviews", "quizzes"]);
  await assert.rejects(deleteBulkFlashcards(topicScope, preview.confirmation), { status: 409 });
});

test("subject scope includes sibling topics and unassigned cards while preserving unrelated data", async t => {
  const state = fixture(t);
  const preview = await previewBulkDelete(subjectScope);
  assert.equal(preview.topicName, null);
  assert.equal(preview.count, 504);
  assert.equal(await deleteBulkFlashcards(subjectScope, preview.confirmation), 504);
  assert.deepEqual(state.cards.map(card => card.question), ["Card 505", "Card 506"]);
  assert.deepEqual(state.quizzes.map(quiz => quiz.id), ["completed affected", "unrelated", "other learner"]);
  assert.equal(state.reviews.length, 3);
});

test("ownership and scope changes, same-count replacement, renames, and expiry reject before deleting", async t => {
  const state = fixture(t);
  await assert.rejects(previewBulkDelete({ ...topicScope, userId: "other" }), { status: 404 });
  await assert.rejects(previewBulkDelete({ ...topicScope, topicId: "wrong" }), { status: 404 });
  const preview = await previewBulkDelete(topicScope);
  await assert.rejects(deleteBulkFlashcards({ ...topicScope, userId: "other" }, preview.confirmation), { status: 404 });
  await assert.rejects(deleteBulkFlashcards(subjectScope, preview.confirmation), { status: 409 });
  const edited = state.cards[0];
  const previousQuestion = edited.question;
  edited.question = "Edited in place";
  await assert.rejects(deleteBulkFlashcards(topicScope, preview.confirmation), { status: 409 });
  edited.question = previousQuestion;
  state.swap();
  await assert.rejects(deleteBulkFlashcards(topicScope, preview.confirmation), { status: 409 });
  const current = await previewBulkDelete(topicScope);
  state.rename();
  await assert.rejects(deleteBulkFlashcards(topicScope, current.confirmation), { status: 409 });
  t.mock.method(Date, "now", () => current.expiresAt);
  await assert.rejects(deleteBulkFlashcards(topicScope, current.confirmation), { status: 409 });
  assert.deepEqual(state.writes, []);
});

test("unavailable transactions fail closed and failed cleanup rolls back the transaction", async t => {
  for (const fault of ["transaction", "cleanup"] as const) {
    await t.test(fault, async child => {
      const state = fixture(child, fault);
      const preview = await previewBulkDelete(topicScope);
      await assert.rejects(deleteBulkFlashcards(topicScope, preview.confirmation),
        fault === "transaction" ? TransactionUnavailableError : /cleanup failed/);
      assert.equal(state.cards.length, 506);
      assert.equal(state.reviews.length, 507);
      assert.equal(state.quizzes.length, 5);
      assert.equal(state.ended, 1);
      if (fault === "transaction") assert.deepEqual(state.writes, []);
    });
  }
});

test("HTTP boundary requires a session, trusted origin and exact typed confirmation", () => {
  const source = readFileSync("app/api/subjects/[subjectId]/flashcards/bulk-delete/route.ts", "utf8");
  assert.match(source, /await getCurrentUser\(\)[\s\S]+if \(!user\)[\s\S]+!trustedOrigin\(request\)/);
  assert.match(source, /input\?\.confirm === "DELETE"/);
  assert.match(source, /topics.length > 1/);
  assert.match(source, /await deleteBulkFlashcards\(scope, await confirmation\(request\)\)/);
});
