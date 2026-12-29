import { NextResponse } from "next/server";
import { registerLearner } from "@/lib/auth/flows/register";
import { validOrigin } from "@/lib/auth/http";
import { setPendingIdentity } from "@/lib/auth/tickets";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!validOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const { status, body } = await registerLearner(request, setPendingIdentity);
  return NextResponse.json(body, { status });
}
