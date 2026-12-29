import { privateJson } from "@/lib/auth/admin-http";
import { revokeMobileSession } from "@/lib/auth/mobile-session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await revokeMobileSession(request);
    return privateJson({ message: "Signed out." });
  } catch {
    return privateJson({ message: "Sign-out could not be confirmed. Please retry." }, 503);
  }
}
