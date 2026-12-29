import "server-only";
import { privateJson } from "@/lib/auth/admin-http";
import { validOrigin } from "@/lib/auth/http";
import { getMobileUser } from "@/lib/auth/mobile-session";
import type { FlowResult } from "@/lib/auth/flows/result";

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

/** Public mobile auth POST: same origin rule as web, never cached, errors as { message }. */
export async function mobileAuthPost(request: Request, handle: () => Promise<FlowResult>) {
  if (!validOrigin(request)) return privateJson({ message: "Invalid request origin." }, 403);
  try {
    const { status, body } = await handle();
    return privateJson(body, status);
  } catch {
    return privateJson({ message: "Something went wrong. Please try again." }, 503);
  }
}

type MobileUser = NonNullable<Awaited<ReturnType<typeof getMobileUser>>>;

/** Mobile-only read: the token is the only accepted credential. */
export async function mobileRead(request: Request, load: (user: MobileUser) => Promise<object>) {
  try {
    const user = await getMobileUser(request);
    if (!user) return privateJson({ message: "Please sign in again." }, 401);
    return privateJson(await load(user));
  } catch (error) {
    console.error("Mobile data could not be loaded.", error);
    return privateJson({ message: "We couldn't load this right now. Please try again." }, 500);
  }
}
