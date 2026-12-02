import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { LearnerStatCard } from "@/components/ui/learner-stat-card";
import { ScrollReveal, StaggerItem } from "@/components/motion/scroll-reveal";

export type StudyStatistic = { label: string; value: number | string; detail?: string; icon: LucideIcon; progress?: number; supplementary?: ReactNode; headerAction?: ReactNode };

export function StudyStatistics({ items, columns = 4, label = "Study statistics" }: { items: StudyStatistic[]; columns?: 2 | 3 | 4; label?: string }) {
  const columnClass = columns === 2 ? "grid-cols-2" : columns === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2 lg:grid-cols-4";
  return <ScrollReveal preset="card"><section aria-label={label} data-testid="study-statistics" className={`grid items-stretch gap-3 sm:gap-4 ${columnClass}`}>
    {items.map(({ label: title, value, detail, icon, progress, supplementary, headerAction }, index) => <StaggerItem key={title} index={index} className="h-full"><LearnerStatCard label={title} value={value} icon={icon} detail={detail} progress={progress} supplementary={supplementary} headerAction={headerAction} /></StaggerItem>)}
  </section></ScrollReveal>;
}
