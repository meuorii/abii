import { registerLearner } from "@/lib/auth/flows/register";
import { mobileAuthPost } from "@/lib/auth/mobile-http";
import { issuePendingTicket } from "@/lib/auth/tickets";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return mobileAuthPost(request, async () => {
    let ticket: string | undefined;
    const { status, body } = await registerLearner(request, async userId => { ticket = await issuePendingTicket(userId); });
    return { status, body: ticket ? { ...body, ticket } : body };
  });
}
