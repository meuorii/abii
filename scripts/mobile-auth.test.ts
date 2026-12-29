import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

const secret = "isolated-mobile-auth-test-secret-at-least-32-characters";
const password = "Abii-test-password-123";

// Route handlers import "next/server", which plain Node only resolves with its extension.
registerHooks({ resolve: (specifier, context, nextResolve) => nextResolve(specifier === "next/server" ? "next/server.js" : specifier, context) });

test("mobile login, session checks and logout", { timeout: 180000 }, async () => {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  // Set before importing the routes. Never reads .env.local.
  process.env.MONGODB_URI = mongo.getUri("abii_mobile_auth_test");
  process.env.AUTH_SECRET = secret;
  process.env.AUTH_OTP_SECRET = "isolated-mobile-otp-test-secret-at-least-32-characters";
  delete process.env.APP_BASE_URL;
  delete process.env.TRUSTED_PROXY_IP_HEADER;
  try {
    const { POST: login } = await import("../app/api/auth/mobile/login/route");
    const { GET: me } = await import("../app/api/auth/mobile/me/route");
    const { POST: logout } = await import("../app/api/auth/mobile/logout/route");
    const { MobileSession } = await import("../models/MobileSession");
    const { connectToDatabase } = await import("../lib/mongodb");
    await connectToDatabase();
    const users = mongoose.connection.db!.collection("users");
    const passwordHash = await bcrypt.hash(password, 4);
    const base = { passwordHash, sessionVersion: 0, suspendedAt: null, createdAt: new Date(), updatedAt: new Date() };
    const verified = new mongoose.Types.ObjectId();
    await users.insertMany([
      { ...base, _id: verified, name: "Mobile Student", email: "mobile@example.invalid", emailVerifiedAt: new Date() },
      { ...base, name: "Unverified", email: "unverified@example.invalid", emailVerifiedAt: null },
      { ...base, name: "Suspended", email: "suspended@example.invalid", emailVerifiedAt: new Date(), suspendedAt: new Date() },
    ]);

    const signIn = (email: string, pass = password) => login(new Request("http://localhost/api/auth/mobile/login", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: pass }),
    }));
    const bearer = (token: string) => new Request("http://localhost/api/auth/mobile/me", { headers: { Authorization: `Bearer ${token}` } });

    assert.equal((await signIn("mobile@example.invalid", "wrong-password-123")).status, 401);
    assert.equal((await signIn("nobody@example.invalid")).status, 401);
    assert.equal((await signIn("suspended@example.invalid")).status, 401);
    const unverified = await signIn("unverified@example.invalid");
    assert.equal(unverified.status, 403);
    assert.equal((await unverified.json()).token, undefined);
    assert.equal(await MobileSession.countDocuments(), 0);

    const first = await signIn("mobile@example.invalid");
    assert.equal(first.status, 200);
    assert.equal(first.headers.get("set-cookie"), null);
    const { token } = await first.json();
    const second = (await (await signIn("mobile@example.invalid")).json()).token as string;
    const profile = await me(bearer(token));
    assert.equal(profile.status, 200);
    assert.deepEqual((await profile.json()).user, { name: "Mobile Student", email: "mobile@example.invalid" });

    assert.equal((await me(new Request("http://localhost/api/auth/mobile/me"))).status, 401);
    assert.equal((await me(bearer(`${token}x`))).status, 401);

    const sign = (audience: string, expires: number, jti: string) => new SignJWT({ sv: 0 })
      .setProtectedHeader({ alg: "HS256" }).setSubject(String(verified)).setJti(jti)
      .setIssuer("abii").setAudience(audience).setExpirationTime(expires).sign(new TextEncoder().encode(secret));
    const sessionId = String((await MobileSession.findOne())!._id);
    const now = Math.floor(Date.now() / 1000);
    assert.equal((await me(bearer(await sign("abii-web", now + 600, sessionId)))).status, 401, "web token is not a mobile token");
    assert.equal((await me(bearer(await sign("abii-mobile", now - 60, sessionId)))).status, 401, "expired token");

    // Logout ends only this phone's session.
    assert.equal((await logout(bearer(token))).status, 200);
    assert.equal((await me(bearer(token))).status, 401);
    assert.equal((await me(bearer(second))).status, 200);

    // Password change, reset and suspension raise sessionVersion.
    await users.updateOne({ _id: verified }, { $inc: { sessionVersion: 1 } });
    assert.equal((await me(bearer(second))).status, 401);

    // Shared limit of 10 attempts per email per hour.
    let status = 0;
    for (let attempt = 0; attempt < 11; attempt += 1) status = (await signIn("limited@example.invalid")).status;
    assert.equal(status, 429);
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
});
