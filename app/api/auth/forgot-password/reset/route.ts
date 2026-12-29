import { NextResponse } from "next/server";
import { resetPassword } from "@/lib/auth/flows/recovery";
import { validOrigin } from "@/lib/auth/http";
import { clearResetGrantCookie, readResetGrantCookie } from "@/lib/auth/tickets";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!validOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const { status, body } = await resetPassword(request, await readResetGrantCookie(), () => request.json());
  if (status !== 200) return NextResponse.json(body, { status });
  await clearResetGrantCookie();
  return NextResponse.json({ ...body, redirectTo: "/login" });
}
