"use client";

import { useEffect, useMemo, useState } from "react";
import { LearnerPagination } from "@/components/ui/learner-pagination";

export function PaginatedCollection<T>({ items, pageSize, itemLabel, navigationLabel, children, className = "" }: {
  items: T[];
  pageSize: number;
  itemLabel: string;
  navigationLabel: string;
  children: (pageItems: T[]) => React.ReactNode;
  className?: string;
}) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [currentPage, page]);
  const pageItems = useMemo(() => items.slice((currentPage - 1) * pageSize, currentPage * pageSize), [currentPage, items, pageSize]);

  const content = children(pageItems);
  return <div className={className}>{content}{pageCount > 1 && <LearnerPagination currentPage={currentPage} itemCount={pageItems.length} itemLabel={itemLabel} navigationLabel={navigationLabel} hasPrevious={currentPage > 1} hasNext={currentPage < pageCount} onPrevious={() => setPage(value => Math.max(1, value - 1))} onNext={() => setPage(value => Math.min(pageCount, value + 1))} />}</div>;
}
