import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { loadStudyCalendar } from "@/lib/progress/analytics";
import { isStudyCalendarMonth } from "@/lib/progress/study-calendar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401, headers });
  const params = request.nextUrl.searchParams;
  const month = params.get("month") ?? undefined;
  if (params.size > (month === undefined ? 0 : 1) || (month !== undefined && !isStudyCalendarMonth(month))) {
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
