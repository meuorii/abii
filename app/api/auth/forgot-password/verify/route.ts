import { NextResponse } from "next/server";
import { verifyRecovery } from "@/lib/auth/flows/recovery";
import { validOrigin } from "@/lib/auth/http";
import { setResetGrantCookie } from "@/lib/auth/tickets";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!validOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const { status, body } = await verifyRecovery(request, setResetGrantCookie);
  return NextResponse.json(body, { status });
}
