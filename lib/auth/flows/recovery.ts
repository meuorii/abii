import "server-only";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { after } from "next/server";
import { consumeChallenge, deliverChallenge, hashGrant, newGrant } from "@/lib/auth/challenges";
import { rateAllowed, rateAllowedByTrustedIp } from "@/lib/auth/http";
import { observeSecurity } from "@/lib/auth/security-evidence";
import { normalizeEmail } from "@/lib/auth/validation";
import { sendPasswordResetEmail } from "@/lib/email/brevo";
import { connectToDatabase } from "@/lib/mongodb";
import { notifyAccountSecurityChange } from "@/lib/notifications/producers";
import { AuthChallenge } from "@/models/AuthChallenge";
import { PasswordResetGrant } from "@/models/PasswordResetGrant";
import { activeOrdinaryAccount, User } from "@/models/User";
import { reply, tooMany, type FlowResult } from "./result";

const sent = () => reply(200, { message: "If an account exists for this email, we'll send a recovery code." });

async function emailFrom(request: Request) {
  let body: { email?: unknown }; try { body = await request.json(); } catch { body = {}; }
  return typeof body?.email === "string" ? normalizeEmail(body.email) : "";
}

export async function requestRecovery(request: Request): Promise<FlowResult> {
  const email = await emailFrom(request);
  if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) return reply(400, { message: "Enter a valid email address." });
  if (!(await rateAllowed("recovery", email, 5, 60 * 60_000))) return tooMany();
  if (!(await rateAllowedByTrustedIp(request, "recovery-ip", 20, 60 * 60_000))) return tooMany();
  await connectToDatabase();
  const user = await User.findOne({ email, ...activeOrdinaryAccount }).select("name email").lean();
  if (user) await deliverChallenge(String(user._id), "password_reset", code => sendPasswordResetEmail(user.email, user.name, code));
  return sent();
}

export async function resendRecovery(request: Request): Promise<FlowResult> {
  const email = await emailFrom(request);
  if (!(await rateAllowed("recovery-resend", email || "invalid", 5, 60 * 60_000))) return tooMany();
  if (!(await rateAllowedByTrustedIp(request, "recovery-resend-ip", 20, 60 * 60_000))) return tooMany();
  await connectToDatabase(); const user = await User.findOne({ email, ...activeOrdinaryAccount }).select("name email _id").lean();
  const prior = user && await AuthChallenge.findOne({ userId: user._id, purpose: "password_reset" }).select("resendAvailableAt").lean() as unknown as { resendAvailableAt: Date } | null;
  if (prior && prior.resendAvailableAt > new Date()) return reply(429, { message: "Please wait before requesting another code.", retryAfter: Math.ceil((prior.resendAvailableAt.getTime() - Date.now()) / 1000) });
  if (user) await deliverChallenge(String(user._id), "password_reset", code => sendPasswordResetEmail(user.email, user.name, code));
  return sent();
}

export async function verifyRecovery(request: Request, issueGrant: (grantId: string) => Promise<void>): Promise<FlowResult> {
  let body: { email?: unknown; code?: unknown }; try { body = await request.json(); } catch { body = {}; }
  const email = typeof body?.email === "string" ? normalizeEmail(body.email) : "", code = typeof body?.code === "string" ? body.code : "";
  if (!(await rateAllowed("recovery-verify", email || "invalid", 10, 60 * 60_000))) return tooMany();
  if (!(await rateAllowedByTrustedIp(request, "recovery-verify-ip", 30, 60 * 60_000))) return tooMany();
  await connectToDatabase();
  const user = await User.findOne({ email, ...activeOrdinaryAccount }).select("_id").lean();
  if (!user || !(await consumeChallenge(String(user._id), "password_reset", code))) {
    observeSecurity({ kind: "learner-recovery-denied" });
    return reply(400, { message: "The recovery code is incorrect or expired." });
  }
  const raw = newGrant();
  await PasswordResetGrant.create({ userId: user._id, tokenHash: hashGrant(raw), expiresAt: new Date(Date.now() + 5 * 60_000) });
  // The random grant only ever leaves the server inside a signed ticket.
  await issueGrant(raw);
  await AuthChallenge.deleteMany({ userId: user._id, purpose: "password_reset" });
  return reply(200, { message: "Code verified." });
}

const expired = () => reply(401, { message: "Your reset session expired. Request a new code." });

/** `readBody` is only called after the grant and the rate limits are accepted. */
export async function resetPassword(request: Request, grantId: string | null, readBody: () => Promise<unknown>): Promise<FlowResult> {
  if (!grantId) return expired();
  if (!(await rateAllowed("password-reset", grantId, 5, 60 * 60_000))) return tooMany();
  if (!(await rateAllowedByTrustedIp(request, "password-reset-ip", 20, 60 * 60_000))) return tooMany();
  let body: { password?: unknown; confirmPassword?: unknown }; try { body = (await readBody()) as typeof body; } catch { body = {}; }
  const password = typeof body?.password === "string" ? body.password : "", confirm = typeof body?.confirmPassword === "string" ? body.confirmPassword : "";
  if (password.length < 8 || password.length > 128) return reply(400, { message: "Use a password between 8 and 128 characters." });
  if (password !== confirm) return reply(400, { message: "The passwords do not match." });
  await connectToDatabase();
  const passwordHash = await bcrypt.hash(password, 12);
  const session = await mongoose.startSession();
  let updated = false;
  let securityEvent: { userId: string; operationId: string } | null = null;
  try {
    await session.withTransaction(async () => {
      updated = false;
      const grant = await PasswordResetGrant.findOneAndUpdate({ tokenHash: hashGrant(grantId), expiresAt: { $gt: new Date() }, consumedAt: null }, { $set: { consumedAt: new Date() } }, { new: true, session }).lean() as unknown as { _id: unknown; userId: string } | null;
      if (!grant) return;
      const result = await User.updateOne({ _id: grant.userId, ...activeOrdinaryAccount }, { $set: { passwordHash }, $inc: { sessionVersion: 1 } }, { session });
      if (result.matchedCount !== 1) return;
      await PasswordResetGrant.deleteMany({ userId: grant.userId, _id: { $ne: grant._id } }, { session });
      updated = true;
      securityEvent = { userId: String(grant.userId), operationId: String(grant._id) };
    });
  } finally { await session.endSession(); }
  if (!updated) return expired();
  const committed = securityEvent as { userId: string; operationId: string } | null;
  if (committed) {
    observeSecurity({ kind: "password-reset", learnerId: committed.userId, operation: committed.operationId });
    after(async () => { await notifyAccountSecurityChange(committed.userId, "password_reset", committed.operationId); });
  }
  return reply(200, { message: "Password updated successfully. Please sign in again." });
}
