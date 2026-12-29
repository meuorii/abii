import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { SESSION_COOKIE_OPTIONS } from "./constants";

export const PENDING_COOKIE = "abii_pending_verification";
export const RESET_COOKIE = "abii_password_reset_v2";
const LEGACY_RESET_COOKIE = "abii_password_reset";
const key = () => {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET must contain at least 32 characters.");
  return new TextEncoder().encode(value);
};
async function issue(subject: string, purpose: string, seconds: number) {
  return new SignJWT({ purpose }).setProtectedHeader({ alg: "HS256" }).setSubject(subject).setIssuedAt().setExpirationTime(`${seconds}s`).setIssuer("abii").setAudience("abii-auth-flow").sign(key());
}
async function read(token: string | undefined, purpose: string): Promise<string | null> {
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], issuer: "abii", audience: "abii-auth-flow" }); return payload.purpose === purpose && typeof payload.sub === "string" ? payload.sub : null; } catch { return null; }
}
// Web keeps these tickets in cookies; the mobile app carries the same signed value in request bodies.
export function issuePendingTicket(userId: string) { return issue(userId, "email_verification", 20 * 60); }
export function readPendingTicket(token: string | undefined) { return read(token, "email_verification"); }
export function issueResetTicket(grantId: string) { return issue(grantId, "password_reset", 5 * 60); }
export function readResetTicket(token: string | undefined) { return read(token, "password_reset"); }
export async function setPendingIdentity(userId: string) {
  (await cookies()).set(PENDING_COOKIE, await issuePendingTicket(userId), { ...SESSION_COOKIE_OPTIONS, maxAge: 20 * 60 });
}
export async function readPendingIdentity() { return readPendingTicket((await cookies()).get(PENDING_COOKIE)?.value); }
export async function clearPendingIdentity() { (await cookies()).set(PENDING_COOKIE, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0, expires: new Date(0) }); }
export async function clearAuthFlowCookies() { await clearPendingIdentity(); await clearResetGrantCookie(); }
export async function setResetGrantCookie(grantId: string) { const store = await cookies(); store.set(LEGACY_RESET_COOKIE, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0, expires: new Date(0), path: "/api/auth/forgot-password" }); store.set(RESET_COOKIE, await issueResetTicket(grantId), { ...SESSION_COOKIE_OPTIONS, maxAge: 5 * 60, path: "/" }); }
export async function readResetGrantCookie() { return readResetTicket((await cookies()).get(RESET_COOKIE)?.value); }
export async function clearResetGrantCookie() { const store = await cookies(); store.set(LEGACY_RESET_COOKIE, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0, expires: new Date(0), path: "/api/auth/forgot-password" }); store.set(RESET_COOKIE, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0, expires: new Date(0), path: "/" }); }
