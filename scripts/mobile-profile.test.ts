import assert from "node:assert/strict";
import { test } from "node:test";
import { context } from "./stubs/register-next.mjs";
import { jsonRequest, startTestEnvironment } from "./stubs/test-db";

type Handler = (request: Request) => Promise<Response>;

/* eslint-disable @typescript-eslint/no-explicit-any */
async function call(path: string, method: string, body?: unknown, token?: string) {
  const handlers = await import(`../app/api/${path}/route`) as unknown as Record<string, Handler>;
  const request = jsonRequest(`/api/${path}`, body, { token, method });
  context.headers = request.headers;
  const response = await handlers[method](request);
  return { status: response.status, body: await response.json().catch(() => null) as any };
}

test("the mobile app can read progress and badges, and delete the account, with a token only", { timeout: 240000 }, async () => {
  const stop = await startTestEnvironment("abii_mobile_profile_test");
  try {
    const { connectToDatabase } = await import("../lib/mongodb");
    await connectToDatabase();
    const mongoose = (await import("mongoose")).default;
    const { User } = await import("../models/User");
    const { createMobileSession } = await import("../lib/auth/mobile-session");
    await Promise.all(Object.values(mongoose.models).map(model => model.init().catch(() => undefined)));
    const user = await User.create({ name: "Test", email: "profile@example.invalid", passwordHash: "not-used", emailVerifiedAt: new Date(), sessionVersion: 0 });
    const token = await createMobileSession(String(user._id), 0);

    assert.equal((await call("mobile/progress/dashboard", "GET")).status, 401);
    const progress = await call("mobile/progress/dashboard", "GET", undefined, token);
    assert.equal(progress.status, 200);
    assert.equal(progress.body.summary.totalReviews, 0);
    assert.equal(progress.body.activity.length, 90);
    assert.deepEqual(progress.body.subjects, []);

    assert.equal((await call("badges", "GET", undefined, token)).status, 200);
    assert.equal((await call("account", "DELETE", { confirmation: "delete" }, token)).status, 400);
    assert.equal((await call("account", "DELETE", { confirmation: "DELETE" }, token)).status, 200);
    assert.equal(await User.countDocuments({ _id: user._id }), 0);
    assert.equal((await call("mobile/progress/dashboard", "GET", undefined, token)).status, 401);
  } finally {
    await stop();
  }
});
