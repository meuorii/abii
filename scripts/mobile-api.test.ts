import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { context } from "./stubs/register-next.mjs";
import { jsonRequest, sentCodes, startTestEnvironment } from "./stubs/test-db";

type Handler = (request: Request, context: { params: Promise<Record<string, string>> }) => Promise<Response>;
type Options = { method?: string; token?: string; headers?: Record<string, string>; params?: Record<string, string> };

/* eslint-disable @typescript-eslint/no-explicit-any */
const route = async (path: string): Promise<Record<string, Handler>> => await import(`../app/api/${path}/route`) as any;

async function call(path: string, method: string, body?: unknown, options: Options = {}) {
  const handlers = await route(path);
  const request = jsonRequest(`/api/${path}`, body, { ...options, method });
  context.headers = request.headers;
  const response = await handlers[method](request, { params: Promise.resolve(options.params ?? {}) });
  return { status: response.status, headers: response.headers, body: await response.json().catch(() => null) as any };
}

const password = "Abii-test-password-123";
const otherCode = (code: string) => code === "000000" ? "111111" : "000000";

test("a learner can go from register to results using only the mobile API", { timeout: 240000 }, async () => {
  const stop = await startTestEnvironment("abii_mobile_api_test");
  try {
    const { connectToDatabase } = await import("../lib/mongodb");
    await connectToDatabase();
    const mongoose = (await import("mongoose")).default;
    const { MobileSession } = await import("../models/MobileSession");
    const { User } = await import("../models/User");
    for (const name of readdirSync("models").filter(file => file.endsWith(".ts"))) await import(`../models/${name.replace(/\.ts$/, "")}`);
    await Promise.all(Object.values(mongoose.models).map(model => model.init().catch(() => undefined)));

    async function signUp(name: string, email: string) {
      const created = await call("auth/mobile/register", "POST", { name, email, password, ageGroup: "18+", acceptTerms: true });
      assert.equal(created.status, 201);
      assert.ok(created.body.ticket);
      const code = sentCodes.at(-1)!.code;
      assert.equal((await call("auth/mobile/verify-email", "POST", { ticket: created.body.ticket, code: otherCode(code) })).status, 400);
      assert.equal((await call("auth/mobile/verify-email", "POST", { ticket: "not-a-ticket", code })).status, 401);
      assert.equal((await call("auth/mobile/verify-email/resend", "POST", { ticket: created.body.ticket })).status, 429);
      const verified = await call("auth/mobile/verify-email", "POST", { ticket: created.body.ticket, code });
      assert.equal(verified.status, 200);
      assert.equal(verified.body.user.email, email);
      assert.equal(verified.headers.get("set-cookie"), null);
      return verified.body.token as string;
    }

    // An unverified login gets a ticket, never a token.
    const pending = await call("auth/mobile/register", "POST", { name: "Later", email: "later@example.invalid", password, ageGroup: "18+", acceptTerms: true });
    assert.equal(pending.status, 201);
    const unverified = await call("auth/mobile/login", "POST", { email: "later@example.invalid", password });
    assert.equal(unverified.status, 403);
    assert.equal(unverified.body.code, "EMAIL_VERIFICATION_REQUIRED");
    assert.ok(unverified.body.ticket);
    assert.equal(unverified.body.token, undefined);

    await signUp("Ana Student", "ana@example.invalid");
    const token = (await call("auth/mobile/login", "POST", { email: "ana@example.invalid", password })).body.token as string;
    const intruder = await signUp("Ben Other", "ben@example.invalid");
    assert.equal(context.jar.size, 0, "mobile never sets a cookie");

    // Build study material through the same routes the web uses.
    const folder = await call("subject-folders", "POST", { name: "Science" }, { token });
    assert.equal(folder.status, 201);
    const subject = await call("subjects", "POST", { name: "Biology", subjectFolderId: folder.body.folder.id }, { token });
    assert.equal(subject.status, 201);
    const subjectId = String(subject.body.subject?.id ?? subject.body.id);
    const topic = await call("subjects/[subjectId]/topics", "POST", { name: "Cells" }, { token, params: { subjectId } });
    assert.equal(topic.status, 201);
    const topicId = topic.body.topic.id as string;
    const answers = new Map<string, string>();
    const cardIds: string[] = [];
    for (const [question, answer] of [["Powerhouse of the cell?", "Mitochondria"], ["Holds the DNA?", "Nucleus"], ["Makes proteins?", "Ribosome"], ["Plant food factory?", "Chloroplast"]]) {
      const card = await call("subjects/[subjectId]/flashcards", "POST", { question, answer, topicId, hint: "Think about organelles" }, { token, params: { subjectId } });
      assert.equal(card.status, 201, JSON.stringify(card.body));
      answers.set(question, answer);
      cardIds.push(card.body.card.id);
    }

    // Read endpoints: success, no token, bad token, and nothing of another learner.
    const reads = ["mobile/subjects", "mobile/home", "mobile/review", "mobile/review/setup", "mobile/progress", "mobile/profile"];
    for (const path of reads) {
      assert.equal((await call(path, "GET", undefined, { token })).status, 200, path);
      assert.equal((await call(path, "GET")).status, 401, `${path} without token`);
      assert.equal((await call(path, "GET", undefined, { token: `${token}x` })).status, 401, `${path} bad token`);
      const other = await call(path, "GET", undefined, { token: intruder });
      assert.equal(other.status, 200, path);
      assert.equal(/Biology|Powerhouse|Ana Student|ana@example/.test(JSON.stringify(other.body)), false, `${path} leaked data`);
    }
    assert.equal((await call("mobile/subjects", "GET", undefined, { token })).body.subjects[0].flashcardCount, 4);
    assert.equal((await call("mobile/home", "GET", undefined, { token })).body.review.dueCount, 4);
    assert.equal((await call("mobile/review", "GET", undefined, { token })).body.queue.length, 4);
    assert.equal((await call("mobile/review/setup", "GET", undefined, { token })).body.totalCards, 4);

    // Existing routes with a token.
    const cardParams = { subjectId, flashcardId: cardIds[0] };
    const folderParams = { folderId: folder.body.folder.id as string };
    for (const [path, params] of [["subject-folders", {}], ["subject-folders/[folderId]", folderParams], ["subjects/[subjectId]/topics", { subjectId }], ["subjects/[subjectId]/topics/[topicId]", { subjectId, topicId }], ["subjects/[subjectId]/flashcards", { subjectId }], ["subjects/[subjectId]/flashcards/[flashcardId]", cardParams]] as const) {
      assert.equal((await call(path, "GET", undefined, { token, params })).status, 200, path);
    }
    for (const [path, method, body, params] of [
      ["subject-folders/[folderId]", "GET", undefined, folderParams],
      ["subjects/[subjectId]", "PATCH", { name: "Stolen" }, { subjectId }],
      ["subjects/[subjectId]", "DELETE", { confirmation: "Biology" }, { subjectId }],
      ["subjects/[subjectId]/topics", "GET", undefined, { subjectId }],
      ["subjects/[subjectId]/topics/[topicId]", "GET", undefined, { subjectId, topicId }],
      ["subjects/[subjectId]/flashcards", "GET", undefined, { subjectId }],
      ["subjects/[subjectId]/flashcards/[flashcardId]", "GET", undefined, cardParams],
      ["subjects/[subjectId]/flashcards/[flashcardId]", "DELETE", undefined, cardParams],
    ] as const) {
      const response = await call(path, method, body, { token: intruder, params });
      assert.equal(response.status, 404, `${method} ${path} as another learner: ${response.status}`);
    }

    // Quiz: start, active, resume, hint, answer, finish, results.
    const started = await call("quiz/start", "POST", { scope: "topic", subjectId, topicId, type: "identification" }, { token });
    assert.equal(started.status, 201, JSON.stringify(started.body));
    const params = { sessionId: String(started.body.sessionId) };
    assert.equal((await call("quiz/active", "GET", undefined, { token })).body.sessions.length, 1);
    assert.equal((await call("quiz/active", "GET", undefined, { token: intruder })).body.sessions.length, 0);
    assert.equal((await call("quiz/[sessionId]/resume", "POST", {}, { token, params })).status, 200);
    for (const [path, method, body] of [["quiz/[sessionId]/finish", "GET", undefined], ["quiz/[sessionId]/answer", "POST", { questionIndex: 0, answer: "x" }], ["quiz/[sessionId]/resume", "POST", {}], ["quiz/[sessionId]/finish", "POST", {}], ["quiz/[sessionId]", "DELETE", undefined], ["quiz/[sessionId]/hint", "POST", { questionIndex: 0 }]] as const) {
      const response = await call(path, method, body, { token: intruder, params });
      assert.equal(response.status, 404, `${method} ${path} as another learner: ${response.status}`);
    }
    assert.equal((await call("quiz/[sessionId]/hint", "POST", { questionIndex: 0 }, { token, params, headers: { Origin: "https://evil.example.invalid" } })).status, 403);
    const hint = await call("quiz/[sessionId]/hint", "POST", { questionIndex: 0 }, { token, params });
    assert.equal(hint.status, 200, JSON.stringify(hint.body));

    // Finishing can add a retry round (for example after a hint), so answer until the results arrive.
    let finished: Awaited<ReturnType<typeof call>> | undefined;
    for (let round = 0; round < 3 && !finished?.body.summary; round += 1) {
      const quiz = (await call("quiz/[sessionId]/finish", "GET", undefined, { token, params })).body.session;
      for (const question of quiz.questions.filter((item: { index: number }) => !quiz.results[item.index])) {
        const result = await call("quiz/[sessionId]/answer", "POST", { questionIndex: question.index, answer: answers.get(question.prompt) }, { token, params });
        assert.equal(result.status, 200, JSON.stringify(result.body));
        assert.equal(result.body.result.correct, true);
      }
      finished = await call("quiz/[sessionId]/finish", "POST", {}, { token, params });
      assert.equal(finished.status, 200);
    }
    assert.ok(finished?.body.summary, "results");
    assert.equal((await call("quiz/[sessionId]/finish", "GET", undefined, { token, params })).body.session.status, "completed");

    const second = await call("quiz/start", "POST", { scope: "all", type: "identification" }, { token });
    assert.equal((await call("quiz/[sessionId]", "DELETE", undefined, { token, params: { sessionId: String(second.body.sessionId) } })).status, 200);

    // Account and settings.
    assert.equal((await call("settings", "PATCH", { targetSubjects: 5, defaultLandingPage: "/review", subjectLayout: "list", studyTimezone: "Asia/Manila" }, { token })).status, 200);
    assert.equal((await call("mobile/profile", "GET", undefined, { token })).body.settings.targetSubjects, 5);
    assert.equal((await call("account/profile", "PATCH", { name: "Ana Renamed", email: "ana@example.invalid" }, { token })).status, 200);
    assert.equal((await call("mobile/profile", "GET", undefined, { token: intruder })).body.profile.name, "Ben Other");

    // Every other route that reads the learner: a bad token never falls back to a valid web cookie.
    const { createSession } = await import("../lib/auth/session");
    const ana = (await User.findOne({ email: "ana@example.invalid" }))!;
    await createSession(ana.id, 0);
    assert.equal((await call("quiz/active", "GET")).status, 200, "web cookie still works");
    assert.equal((await call("quiz/active", "GET", undefined, { token: "bad-token" })).status, 401);
    assert.equal((await call("quiz/active", "GET", undefined, { headers: { Authorization: "Basic abc" } })).status, 401);
    const routes = readdirSync("app/api", { recursive: true, encoding: "utf8" }).map(path => path.replace(/\\/g, "/"))
      .filter(path => path.endsWith("/route.ts") && !/^(admin|auth|mobile|internal|support)\//.test(path)).map(path => path.slice(0, -"/route.ts".length));
    const placeholder = "0123456789abcdef01234567";
    const open: string[] = [];
    for (const path of routes) {
      const handlers = await import(pathToFileURL(`app/api/${path}/route.ts`).href) as Record<string, unknown>;
      for (const method of ["GET", "POST", "PATCH", "DELETE"].filter(name => typeof handlers[name] === "function")) {
        for (const bad of ["bad-token", `${intruder}x`]) {
          const response = await call(path, method, method === "GET" ? undefined : {}, { token: bad, params: { subjectId: placeholder, topicId: placeholder, folderId: placeholder, flashcardId: placeholder, sessionId: placeholder, notificationId: placeholder } });
          if (![401, 403].includes(response.status)) open.push(`${method} ${path} -> ${response.status}`);
        }
      }
    }
    assert.deepEqual(open, []);

    // A mobile token never opens admin.
    const { requireAdmin } = await import("../lib/auth/admin-session");
    context.headers = new Headers({ Authorization: `Bearer ${token}` });
    await assert.rejects(requireAdmin(), (error: { status?: number }) => error.status === 401 || error.status === 403);
    context.reset();

    // Password change from the phone: new token, old ones end, no cookie.
    const otherPhone = (await call("auth/mobile/login", "POST", { email: "ana@example.invalid", password })).body.token as string;
    const changed = await call("account/password", "PATCH", { currentPassword: password, newPassword: "Changed-password-456", confirmPassword: "Changed-password-456" }, { token });
    assert.equal(changed.status, 200);
    assert.ok(changed.body.token);
    assert.equal(context.jar.size, 0);
    for (const old of [token, otherPhone]) assert.equal((await call("mobile/home", "GET", undefined, { token: old })).status, 401);
    assert.equal((await call("mobile/home", "GET", undefined, { token: changed.body.token })).status, 200);
    assert.equal(await MobileSession.countDocuments({ userId: ana._id }), 1);

    // Forgot password with tickets.
    const email = "ana@example.invalid";
    assert.equal((await call("auth/mobile/forgot-password", "POST", { email: "nobody@example.invalid" })).status, 200);
    assert.equal((await call("auth/mobile/forgot-password", "POST", { email })).status, 200);
    const recovery = sentCodes.at(-1)!.code;
    assert.equal((await call("auth/mobile/forgot-password/resend", "POST", { email })).status, 429);
    assert.equal((await call("auth/mobile/forgot-password/verify", "POST", { email, code: otherCode(recovery) })).status, 400);
    const granted = await call("auth/mobile/forgot-password/verify", "POST", { email, code: recovery });
    assert.equal(granted.status, 200);
    const next = { password: "Reset-password-789", confirmPassword: "Reset-password-789" };
    assert.equal((await call("auth/mobile/forgot-password/reset", "POST", { ...next, ticket: "not-a-ticket" })).status, 401);
    assert.equal((await call("auth/mobile/forgot-password/reset", "POST", { ...next, ticket: granted.body.ticket })).status, 200);
    assert.equal((await call("auth/mobile/forgot-password/reset", "POST", { ...next, ticket: granted.body.ticket })).status, 401, "ticket works once");
    assert.equal((await call("mobile/home", "GET", undefined, { token: changed.body.token })).status, 401);

    // Deleting the account removes its phone sessions only.
    const last = (await call("auth/mobile/login", "POST", { email, password: next.password })).body.token as string;
    assert.equal((await call("account", "DELETE", { confirmation: "DELETE" }, { token: last })).status, 200);
    assert.equal(await MobileSession.countDocuments({ userId: ana._id }), 0);
    assert.ok(await MobileSession.countDocuments() > 0);
    assert.equal((await call("mobile/home", "GET", undefined, { token: last })).status, 401);
  } finally {
    await stop();
  }
});
