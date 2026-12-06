"use server";

import { getCurrentUser } from "@/lib/auth/session";
import { loadDashboardReview } from "@/lib/dashboard/review-data";

export async function retryDashboardReview() {
  const user = await getCurrentUser();
  if (!user) return null;
  try {
    return await loadDashboardReview(user._id);
  } catch (error) {
    console.error("Dashboard review retry failed.", error);
    return null;
  }
}
