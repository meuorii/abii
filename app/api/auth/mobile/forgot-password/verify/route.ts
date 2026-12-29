import { verifyRecovery } from "@/lib/auth/flows/recovery";
import { mobileAuthPost } from "@/lib/auth/mobile-http";
import { issueResetTicket } from "@/lib/auth/tickets";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return mobileAuthPost(request, async () => {
    let ticket: string | undefined;
    const { status, body } = await verifyRecovery(request, async grantId => { ticket = await issueResetTicket(grantId); });
    return { status, body: ticket ? { ...body, ticket } : body };
  });
}
