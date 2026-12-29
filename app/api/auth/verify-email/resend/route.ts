import { NextResponse } from "next/server";
import { resendVerification } from "@/lib/auth/flows/verification";
import { validOrigin } from "@/lib/auth/http";
import { readSessionUserId } from "@/lib/auth/session";
import { readPendingIdentity, setPendingIdentity } from "@/lib/auth/tickets";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!validOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  let userId = await readPendingIdentity();
  if (!userId) userId = await readSessionUserId(); // permits a signed pre-rollout JWT to enter the restricted verification flow
  if (!userId) return NextResponse.json({ message: "Please sign in to request verification." }, { status: 401 });
  const { status, body } = await resendVerification(request, userId, setPendingIdentity);
  return NextResponse.json(body, { status });
}
