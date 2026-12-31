import assert from "node:assert/strict";
import { test } from "node:test";
import { context } from "./stubs/register-next.mjs";
import { jsonRequest, sentCodes, startTestEnvironment } from "./stubs/test-db";

test("web register, verify, resend and password recovery keep their behaviour", { timeout: 180000 }, async () => {
  const stop = await startTestEnvironment("abii_web_auth_flows_test");
  try {
    const { POST: register } = await import("../app/api/auth/register/route");
    const { POST: verify } = await import("../app/api/auth/verify-email/route");
    const { POST: resend } = await import("../app/api/auth/verify-email/resend/route");
    const { POST: forgot } = await import("../app/api/auth/forgot-password/route");
    const { POST: forgotResend } = await import("../app/api/auth/forgot-password/resend/route");
    const { POST: forgotVerify } = await import("../app/api/auth/forgot-password/verify/route");
    const { POST: reset } = await import("../app/api/auth/forgot-password/reset/route");
    const { connectToDatabase } = await import("../lib/mongodb");
    const { User } = await import("../models/User");
    await connectToDatabase();
    await User.init();
    const call = async (handler: (request: Request) => Promise<Response>, body: unknown) => {
      const response = await handler(jsonRequest("/api", body));
      return { status: response.status, body: await response.json() };
    };
    const account = { name: "Web Student", email: "web@example.invalid", password: "Abii-test-password-123", ageGroup: "13-17", acceptTerms: true, guardianConfirmed: true };

    assert.equal((await call(register, { name: "", email: "bad", password: "1" })).status, 400);
    const noConsent = await call(register, { name: account.name, email: account.email, password: account.password });
    assert.equal(noConsent.status, 400);
    assert.deepEqual(Object.keys(noConsent.body.errors).sort(), ["acceptTerms", "ageGroup"]);
    assert.equal((await call(register, { ...account, guardianConfirmed: false })).status, 400);
    const created = await call(register, account);
    const saved = await User.findOne({ email: account.email }).lean();
    assert.equal(saved?.ageGroup, "13-17");
    assert.equal(saved?.guardianConfirmed, true);
    assert.ok(saved?.termsAcceptedAt);
    assert.ok(saved?.termsVersion);
    assert.equal(created.status, 201);
    assert.equal(created.body.code, "EMAIL_VERIFICATION_REQUIRED");
    assert.ok(context.jar.has("abii_pending_verification"));
    assert.equal(context.jar.has("abii_session"), false);
    assert.equal((await call(register, account)).status, 409);

    const waiting = await call(resend, {});
    assert.equal(waiting.status, 429);
    assert.ok(waiting.body.retryAfter > 0);

    const code = sentCodes.at(-1)!.code;
    assert.equal((await call(verify, { code: code === "000000" ? "111111" : "000000" })).status, 400);
    const verified = await call(verify, { code });
    assert.equal(verified.status, 200);
    assert.equal(verified.body.redirectTo, "/dashboard");
    assert.ok(context.jar.has("abii_session"));
    assert.equal(context.jar.has("abii_pending_verification"), false);
    assert.equal((await call(verify, { code })).status, 401, "no pending ticket left");

    context.reset();
    const unknown = await call(forgot, { email: "nobody@example.invalid" });
    const known = await call(forgot, { email: account.email });
    assert.deepEqual([known.status, known.body], [unknown.status, unknown.body], "does not reveal accounts");
    assert.equal((await call(forgot, { email: "nope" })).status, 400);
    assert.equal((await call(forgotResend, { email: account.email })).status, 429);
    const recovery = sentCodes.at(-1)!.code;
    assert.equal((await call(forgotVerify, { email: account.email, code: recovery === "000000" ? "111111" : "000000" })).status, 400);
    assert.equal((await call(reset, { password: "New-password-456", confirmPassword: "New-password-456" })).status, 401);
    assert.equal((await call(forgotVerify, { email: account.email, code: recovery })).status, 200);
    assert.ok(context.jar.has("abii_password_reset_v2"));
    assert.equal((await call(reset, { password: "short", confirmPassword: "short" })).status, 400);
    assert.equal((await call(reset, { password: "New-password-456", confirmPassword: "different-456" })).status, 400);
    const done = await call(reset, { password: "New-password-456", confirmPassword: "New-password-456" });
    assert.equal(done.status, 200);
    assert.equal(done.body.redirectTo, "/login");
    assert.equal(context.jar.has("abii_password_reset_v2"), false);
    assert.equal((await User.findOne({ email: account.email }))!.sessionVersion, 1);
  } finally {
    await stop();
  }
});
