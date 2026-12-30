import { redirect } from "next/navigation";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { ProgressDashboard } from "@/components/progress/progress-dashboard";
import { getCurrentUser } from "@/lib/auth/session";
import { PageLoadingSkeleton } from "@/components/ui/page-loading-skeleton";
import { loadProgressPayload } from "@/lib/progress/dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const payload = await loadProgressPayload(user);

  return (
    <ProgressDashboard data={payload} skeleton={<PageLoadingSkeleton variant="progress" />} hero={
        <AbiiPageHero
          variant="progress"
          headingId="progress-hero-title"
          eyebrow={<p>Your learning journey</p>}
          title={<h1 className="abii-hero-heading">See how far you&apos;ve <span className="abii-hero-emphasis">come.</span></h1>}
          description={<p className="max-w-md">Track your study habits and mastery progress.</p>}
          mascotSrc="/dashboard-hero/progress.png"
          mascotAlt="Abii cheering you on"
          priority
        />
    } />
  );
}
