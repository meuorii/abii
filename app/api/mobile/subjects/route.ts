import { mobileRead } from "@/lib/auth/mobile-http";
import { listWorkspaceSubjects } from "@/lib/subjects/workspace-data";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return mobileRead(request, async user => ({ subjects: await listWorkspaceSubjects(user._id) }));
}
