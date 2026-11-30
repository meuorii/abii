import { ChevronLeft, ChevronRight } from "lucide-react";
import { SkeletonBlock } from "@/components/ui/skeleton";

export type LearnerPaginationProps = {
  currentPage: number;
  itemCount?: number;
  itemLabel?: string;
  hasPrevious: boolean;
  hasNext: boolean;
  pending?: boolean;
  onPrevious: () => void;
  onNext: () => void;
  className?: string;
  navigationLabel?: string;
};

export function LearnerPagination({ currentPage, itemCount, itemLabel = "items", hasPrevious, hasNext, pending = false, onPrevious, onNext, className = "", navigationLabel = "Pagination" }: LearnerPaginationProps) {
  const noun = itemCount === 1 ? itemLabel.replace(/s$/, "") : itemLabel;
  const countLabel = itemCount === undefined ? pending ? "Loading items…" : "Item count unavailable" : `${itemCount} ${noun} on this page`;
  return <nav aria-label={navigationLabel} className={`flex min-w-0 items-center justify-between gap-3 border-t border-border px-4 py-4 sm:px-5 ${className}`}>
    <div className="min-w-0" aria-live="polite" aria-atomic="true">
      <p className="text-sm font-semibold text-foreground">Page {currentPage}</p>
      <p className="text-xs leading-5 text-muted">{countLabel}</p>
      <span className="sr-only" role="status">Page {currentPage}, {itemCount === undefined ? countLabel : `${itemCount} ${noun} on this page`}{pending ? ". Loading page." : "."}</span>
    </div>
    <div className="flex shrink-0 items-center gap-2">
      <button type="button" aria-label="Previous page" disabled={!hasPrevious || pending} onClick={onPrevious} className="flex size-11 items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:cursor-not-allowed disabled:bg-background disabled:text-muted disabled:opacity-60"><ChevronLeft aria-hidden="true" className="size-[18px]"/></button>
      <button type="button" aria-label="Next page" disabled={!hasNext || pending} onClick={onNext} className="flex size-11 items-center justify-center rounded-xl bg-secondary-surface text-primary transition-colors hover:bg-surface-hover hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:cursor-not-allowed disabled:bg-background disabled:text-muted disabled:opacity-60"><ChevronRight aria-hidden="true" className="size-[18px]"/></button>
    </div>
  </nav>;
}

export function LearnerPaginationSkeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`flex min-w-0 items-center justify-between gap-3 border-t border-border px-4 py-4 sm:px-5 ${className}`}>
    <div className="space-y-2"><SkeletonBlock className="h-4 w-16 rounded"/><SkeletonBlock className="h-3 w-36 max-w-full rounded"/></div>
    <div className="flex shrink-0 gap-2"><SkeletonBlock className="size-11 rounded-xl"/><SkeletonBlock className="size-11 rounded-xl"/></div>
  </div>;
}
