import { resetPassword } from "@/lib/auth/flows/recovery";
import { mobileAuthPost, readBody } from "@/lib/auth/mobile-http";
import { readResetTicket } from "@/lib/auth/tickets";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return mobileAuthPost(request, async () => {
    const body = await readBody(request);
    const grantId = await readResetTicket(typeof body.ticket === "string" ? body.ticket : undefined);
    return resetPassword(request, grantId, async () => body);
  });
}
