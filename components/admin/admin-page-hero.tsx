import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { MainPageHeroSkeleton } from "@/components/ui/main-page-skeletons";

const adminPages = {
  overview: { eyebrow: "Your platform at a glance", heading: "Everything in ", highlight: "one view.", description: "Your platform, people, and activity." },
  users: { eyebrow: "People come first", heading: "Every learner ", highlight: "matters.", description: "Manage accounts and keep Abii welcoming." },
  analytics: { eyebrow: "Every insight matters", heading: "See how learning ", highlight: "grows.", description: "Understand the activity behind every study session." },
  performance: { eyebrow: "Built for better experiences", heading: "Keep things running ", highlight: "smoothly.", description: "Monitor Abii’s speed, stability, and reliability." },
  security: { eyebrow: "Trust starts here", heading: "Safety in ", highlight: "every step.", description: "Monitor security activity and protect the Abii community." },
  announcements: { eyebrow: "Stay connected", heading: "Keep everyone ", highlight: "in the loop.", description: "Share meaningful updates with the Abii community." },
  support: { eyebrow: "Every voice matters", heading: "Here to help, ", highlight: "always.", description: "Keep conversations organized and support within reach." },
  settings: { eyebrow: "Thoughtful by design", heading: "Make every detail ", highlight: "count.", description: "Manage the essentials that keep Abii running your way." },
} as const;

export type AdminPageKey = keyof typeof adminPages;

export function AdminPageHero({ page, smartImport = false }: { page: AdminPageKey; smartImport?: boolean }) {
  const content = smartImport && page === "settings"
    ? { eyebrow: "ADMIN SETTINGS", heading: "Smart Import", highlight: "", description: "Manage document imports." }
    : adminPages[page];
  return <AbiiPageHero variant="admin-overview" headingId="admin-page-title" priority className="admin-page-hero"
    eyebrow={content.eyebrow}
    title={<h1 className="abii-hero-heading">{content.heading}<span className="abii-hero-emphasis">{content.highlight}</span></h1>}
    description={<p className="max-w-[42ch]">{content.description}</p>}
    mascotSrc={`/dashboard-hero/admin/admin-${page}.png`} mascotAlt="" />;
}

export function AdminPageHeroSkeleton() {
  return <div role="status" aria-label="Loading page summary" aria-busy="true"><MainPageHeroSkeleton variant="admin" /></div>;
}
