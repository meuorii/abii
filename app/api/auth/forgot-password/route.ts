import { NextResponse } from "next/server";
import { requestRecovery } from "@/lib/auth/flows/recovery";
import { validOrigin } from "@/lib/auth/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!validOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const { status, body } = await requestRecovery(request);
  return NextResponse.json(body, { status });
}
