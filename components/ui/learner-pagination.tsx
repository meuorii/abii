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
  editorialRange?: { first: number; last: number; total: number; pageCount: number };
};

const editorialFooter = "flex-col items-stretch px-0 @min-[27rem]/progress-card:flex-row @min-[27rem]/progress-card:items-center sm:px-0";
const editorialControls = "grid grid-cols-2 gap-2";
const editorialButton = "min-h-11 min-w-0 gap-1 px-2 text-sm font-semibold";

export function LearnerPagination({ currentPage, itemCount, itemLabel = "items", hasPrevious, hasNext, pending = false, onPrevious, onNext, className = "", navigationLabel = "Pagination", editorialRange }: LearnerPaginationProps) {
  const noun = itemCount === 1 ? itemLabel.replace(/s$/, "") : itemLabel;
  const countLabel = itemCount === undefined ? pending ? "Loading items…" : "Item count unavailable" : `${itemCount} ${noun} on this page`;
  const layout = editorialRange ? editorialFooter : "items-center px-4 sm:px-5";
  const buttonSize = editorialRange ? editorialButton : "size-11";
  return <nav aria-label={navigationLabel} className={`flex min-w-0 justify-between gap-3 border-t border-border py-4 ${layout} ${className}`}>
    <div className="min-w-0" aria-live="polite" aria-atomic="true">
      {editorialRange ? <>
        <p className="text-sm font-semibold text-foreground">Showing {editorialRange.first}–{editorialRange.last} of {editorialRange.total} {itemLabel}</p>
        <p className="text-xs leading-5 text-muted">Page {currentPage} of {editorialRange.pageCount}</p>
      </> : <>
      <p className="text-sm font-semibold text-foreground">Page {currentPage}</p>
      <p className="text-xs leading-5 text-muted">{countLabel}</p>
      <span className="sr-only" role="status">Page {currentPage}, {itemCount === undefined ? countLabel : `${itemCount} ${noun} on this page`}{pending ? ". Loading page." : "."}</span>
      </>}
    </div>
    <div className={editorialRange ? editorialControls : "flex shrink-0 items-center gap-2"}>
      <button type="button" aria-label="Previous page" disabled={!hasPrevious || pending} onClick={onPrevious} className={`flex items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors enabled:hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:cursor-not-allowed disabled:bg-background disabled:text-muted disabled:opacity-60 ${buttonSize}`}><ChevronLeft aria-hidden="true" className="size-[18px] shrink-0"/>{editorialRange && "Previous"}</button>
      <button type="button" aria-label="Next page" disabled={!hasNext || pending} onClick={onNext} className={`flex items-center justify-center rounded-xl bg-secondary-surface transition-colors enabled:hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover disabled:cursor-not-allowed disabled:bg-background disabled:text-muted disabled:opacity-60 ${editorialRange ? "text-foreground" : "text-primary hover:text-primary-hover"} ${buttonSize}`}>{editorialRange && "Next"}<ChevronRight aria-hidden="true" className="size-[18px] shrink-0"/></button>
    </div>
  </nav>;
}

export function LearnerPaginationSkeleton({ className = "", editorial = false }: { className?: string; editorial?: boolean }) {
  return <div aria-hidden="true" className={`flex min-w-0 justify-between gap-3 border-t border-border py-4 ${editorial ? editorialFooter : "items-center px-4 sm:px-5"} ${className}`}>
    <div className="space-y-2"><SkeletonBlock className="h-4 w-16 rounded"/><SkeletonBlock className="h-3 w-36 max-w-full rounded"/></div>
    <div className={editorial ? editorialControls : "flex shrink-0 gap-2"}>{[0, 1].map((button) => <SkeletonBlock key={button} className={editorial ? "h-11 min-w-20 rounded-xl" : "size-11 rounded-xl"}/>)}</div>
  </div>;
}
