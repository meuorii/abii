import { observeSecurity } from "@/lib/auth/security-evidence";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, CHALLENGE_COOKIE } from "@/lib/auth/admin-session";
import { verifyLearnerEmail } from "@/lib/auth/flows/verification";
import { clearPendingIdentity, readPendingIdentity } from "@/lib/auth/tickets";
import { createSession } from "@/lib/auth/session";
import { validOrigin } from "@/lib/auth/http";
import { safeNextPath } from "@/lib/auth/redirect";
export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!validOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const jar = await cookies();
  if (jar.has(ADMIN_COOKIE) || jar.has(CHALLENGE_COOKIE)) {
    return NextResponse.json({ message: "Sign out before verifying an ordinary account." }, { status: 409 });
  }
  const userId = await readPendingIdentity();
  if (!userId) return NextResponse.json({ message: "Your verification session expired. Please sign in again." }, { status: 401 });
  let body: { code?: unknown; next?: unknown }; try { body = await request.json(); } catch { body = {}; }
  const code = typeof body.code === "string" ? body.code : "";
  const verified = await verifyLearnerEmail(userId, code);
  if ("failure" in verified) return NextResponse.json(verified.failure.body, { status: verified.failure.status });
  await createSession(userId, verified.sessionVersion);
  await clearPendingIdentity();
  observeSecurity({ kind: "email-login", learnerId: userId, operation: "first-verification" });
  return NextResponse.json({ message: "Email verified. Welcome to Abii!", redirectTo: safeNextPath(typeof body.next === "string" ? body.next : null) });
}
