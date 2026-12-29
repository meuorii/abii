import "server-only";
import { SignJWT, jwtVerify } from "jose";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { SESSION_DURATION_SECONDS, SESSION_ISSUER } from "@/lib/auth/constants";
import { MobileSession } from "@/models/MobileSession";
import { activeOrdinaryAccount, User } from "@/models/User";

// A different audience from the web cookie, so neither token is accepted as the other.
export const MOBILE_SESSION_AUDIENCE = "abii-mobile";

function getSessionSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to a random value of at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function createMobileSession(userId: string, expectedVersion: number): Promise<string> {
  await connectToDatabase();
  const account = await User.findOne({ _id: userId, ...activeOrdinaryAccount }).select("emailVerifiedAt sessionVersion").lean();
  if (!account || (account.sessionVersion ?? 0) !== expectedVersion || !(account.emailVerifiedAt instanceof Date)) {
    throw new Error("Email verification is required before signing in.");
  }
  const now = Math.floor(Date.now() / 1000);
  const session = await MobileSession.create({ userId, sessionVersion: expectedVersion, expiresAt: new Date((now + SESSION_DURATION_SECONDS) * 1000) });
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setJti(String(session._id))
    .setIssuedAt(now)
    .setExpirationTime(now + SESSION_DURATION_SECONDS)
    .setIssuer(SESSION_ISSUER)
    .setAudience(MOBILE_SESSION_AUDIENCE)
    .sign(getSessionSecret());
}

async function readClaims(request: Request): Promise<{ userId: string; sessionId: string } | null> {
  const match = /^Bearer ([A-Za-z0-9._-]+)$/.exec(request.headers.get("authorization") ?? "");
  if (!match) return null;
  const secret = getSessionSecret();
  try {
    const { payload } = await jwtVerify(match[1], secret, { algorithms: ["HS256"], issuer: SESSION_ISSUER, audience: MOBILE_SESSION_AUDIENCE });
    if (!mongoose.isValidObjectId(payload.sub) || !mongoose.isValidObjectId(payload.jti)) return null;
    return { userId: payload.sub as string, sessionId: payload.jti as string };
  } catch {
    return null;
  }
}

/** The signed-in mobile user, or null. Ignores cookies on purpose. */
export async function getMobileUser(request: Request) {
  const claims = await readClaims(request);
  if (!claims) return null;
  await connectToDatabase();
  const session = await MobileSession.findOne({ _id: claims.sessionId, userId: claims.userId, expiresAt: { $gt: new Date() } }).read("primary").lean();
  if (!session) return null;
  const user = await User.findOne({ _id: claims.userId, ...activeOrdinaryAccount }).read("primary").select("name email createdAt profileImage settings.studyTimezone emailVerifiedAt sessionVersion").lean();
  // A password change, reset or suspension raises sessionVersion and ends older sessions.
  if (!user || !(user.emailVerifiedAt instanceof Date) || (user.sessionVersion ?? 0) !== session.sessionVersion) return null;
  return user;
}

/** Removes this phone's session. Safe to repeat. */
export async function revokeMobileSession(request: Request): Promise<void> {
  const claims = await readClaims(request);
  if (!claims) return;
  await connectToDatabase();
  await MobileSession.deleteOne({ _id: claims.sessionId, userId: claims.userId });
}
