import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStudyCalendar } from "@/lib/progress/analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401, headers });
  const month = request.nextUrl.searchParams.get("month") ?? undefined;
  if (month !== undefined && !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month)) {
    return NextResponse.json({ error: "Invalid calendar month" }, { status: 400, headers });
  }
  try {
    return NextResponse.json(await loadStudyCalendar(user._id, month), { headers });
  } catch (error) {
    if (error instanceof RangeError && error.message === "Invalid study calendar month") {
      return NextResponse.json({ error: error.message }, { status: 400, headers });
    }
    console.error("Study calendar retrieval failed.", error);
    return NextResponse.json({ error: "Study calendar is unavailable" }, { status: 503, headers });
  }
}
