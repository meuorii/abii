import assert from "node:assert/strict";
import { test } from "node:test";
import { context } from "./stubs/register-next.mjs";
import { jsonRequest, startTestEnvironment } from "./stubs/test-db";

type Handler = (request: Request, context: { params: Promise<Record<string, string>> }) => Promise<Response>;
type Options = { token?: string; params?: Record<string, string>; headers?: Record<string, string>; query?: string };

/* eslint-disable @typescript-eslint/no-explicit-any */
async function call(path: string, method: string, body?: unknown, options: Options = {}) {
  const handlers = await import(`../app/api/${path}/route`) as unknown as Record<string, Handler>;
  const request = jsonRequest(`/api/${path}${options.query ?? ""}`, body, { ...options, method });
  context.headers = request.headers;
  const response = await handlers[method](request, { params: Promise.resolve(options.params ?? {}) });
  return { status: response.status, body: await response.json().catch(() => null) as any };
}

test("the mobile app can manage its library and paste import with a token only", { timeout: 240000 }, async () => {
  const stop = await startTestEnvironment("abii_mobile_subjects_test");
  try {
    const { connectToDatabase } = await import("../lib/mongodb");
    await connectToDatabase();
    const mongoose = (await import("mongoose")).default;
    const { User } = await import("../models/User");
    const { createMobileSession } = await import("../lib/auth/mobile-session");
    for (const name of ["Subject", "SubjectFolder", "Topic", "Flashcard", "Folder", "SmartImport"]) await import(`../models/${name}`);
    await Promise.all(Object.values(mongoose.models).map(model => model.init().catch(() => undefined)));

    async function learner(email: string) {
      const user = await User.create({ name: "Test", email, passwordHash: "not-used", emailVerifiedAt: new Date(), sessionVersion: 0 });
      return createMobileSession(String(user._id), 0);
    }
    const token = await learner("library@example.invalid");
    const other = await learner("other@example.invalid");

    const folder = await call("subject-folders", "POST", { name: "Semester 1" }, { token });
    assert.equal(folder.status, 201);
    const subject = await call("subjects", "POST", { name: "Biology", subjectFolderId: folder.body.folder.id }, { token });
    assert.equal(subject.status, 201);
    const subjectId = subject.body.subject.id as string;
    const topic = await call("subjects/[subjectId]/topics", "POST", { name: "Cells" }, { token, params: { subjectId } });
    assert.equal(topic.status, 201);
    const topicId = topic.body.topic.id as string;

    const route = "mobile/subjects/[subjectId]/topics/[topicId]/import";
    const params = { subjectId, topicId };
    const job = "11111111-1111-4111-8111-111111111111";
    const query = `?job=${job}&action=paste`;
    const paste = { text: "What makes ATP?\tMitochondria\nWhat makes proteins?\tRibosome", format: "auto", excludeInvalid: false };

    assert.equal((await call(route, "POST", paste, { params, query })).status, 401);
    assert.equal((await call(route, "POST", paste, { token: other, params, query })).status, 404);
    const review = await call(route, "POST", paste, { token, params, query });
    assert.equal(review.status, 200);
    assert.equal(review.body.review.cards.length, 2);

    const save = { token, params, query: `?job=${job}&action=save` };
    const cards = review.body.review.cards;
    assert.equal((await call(route, "POST", { cards }, { ...save, token: other })).status, 404);
    const saved = await call(route, "POST", { cards }, save);
    assert.equal(saved.status, 200);
    assert.equal(saved.body.result.saved, 2);

    const listed = await call("subjects/[subjectId]/flashcards", "GET", undefined, { token, params: { subjectId } });
    assert.equal(listed.body.cards.length, 2);

    // A discarded draft cannot be saved afterwards.
    const second = "22222222-2222-4222-8222-222222222222";
    const draft = await call(route, "POST", { ...paste, text: "What is DNA?\tGenetic material" }, { token, params, query: `?job=${second}&action=paste` });
    assert.equal((await call(route, "DELETE", undefined, { token, params, query: `?job=${second}` })).status, 200);
    assert.equal((await call(route, "POST", { cards: draft.body.review.cards }, { token, params, query: `?job=${second}&action=save` })).status, 410);

    // Another learner sees none of it.
    assert.equal((await call("subjects/[subjectId]/flashcards", "GET", undefined, { token: other, params: { subjectId } })).status, 404);
  } finally {
    await stop();
  }
});
