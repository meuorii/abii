import { privateJson } from "@/lib/auth/admin-http";

/** Reachability check for the mobile app. Does not touch the database. */
export function GET() {
  return privateJson({ status: "ok" });
}
