import { resendVerification } from "@/lib/auth/flows/verification";
import { mobileAuthPost, readBody } from "@/lib/auth/mobile-http";
import { issuePendingTicket, readPendingTicket } from "@/lib/auth/tickets";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return mobileAuthPost(request, async () => {
    const { ticket } = await readBody(request);
    const userId = await readPendingTicket(typeof ticket === "string" ? ticket : undefined);
    if (!userId) return { status: 401, body: { message: "Please sign in to request verification." } };
    let renewed: string | undefined;
    const { status, body } = await resendVerification(request, userId, async id => { renewed = await issuePendingTicket(id); });
    return { status, body: renewed ? { ...body, ticket: renewed } : body };
  });
}
