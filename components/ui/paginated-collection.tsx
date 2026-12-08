"use client";

import { useEffect, useMemo, useState } from "react";
import { paginationWindow } from "./pagination-window";
import { LearnerPagination } from "@/components/ui/learner-pagination";

export function PaginatedCollection<T>({ items, pageSize, itemLabel, navigationLabel, children, className = "", page: controlledPage, onPageChange, onPageNavigate, editorial = false }: {
  items: T[];
  pageSize: number;
  itemLabel: string;
  navigationLabel: string;
  children: (pageItems: T[]) => React.ReactNode;
  className?: string;
  page?: number;
  onPageChange?: (page: number) => void;
  onPageNavigate?: () => void;
  editorial?: boolean;
}) {
  const [localPage, setLocalPage] = useState(1);
  const page = controlledPage ?? localPage;
  const { page: currentPage, pageCount, start, end } = paginationWindow(items.length, pageSize, page);
  useEffect(() => {
    if (page !== currentPage) (onPageChange ?? setLocalPage)(currentPage);
  }, [currentPage, page, onPageChange]);
  const pageItems = useMemo(() => items.slice(start, end), [start, end, items]);

  function navigate(nextPage: number) {
    (onPageChange ?? setLocalPage)(nextPage);
    onPageNavigate?.();
  }

  const content = children(pageItems);
  return <div className={className}>{content}{pageCount > 1 && <LearnerPagination currentPage={currentPage} itemCount={pageItems.length} itemLabel={itemLabel} navigationLabel={navigationLabel} hasPrevious={currentPage > 1} hasNext={currentPage < pageCount} onPrevious={() => navigate(Math.max(1, currentPage - 1))} onNext={() => navigate(Math.min(pageCount, currentPage + 1))} editorialRange={editorial ? { first: start + 1, last: end, total: items.length, pageCount } : undefined} />}</div>;
}
