"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import { ArticleCard } from "./article-card";
import type { BlogArticle } from "./blog-data";
import type { ReadArticle } from "./article-reader-state";

export function ArticleGrid({ articles, onRead }: { articles: BlogArticle[]; onRead: ReadArticle }) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(1);
  useLayoutEffect(() => {
    const grid = gridRef.current?.firstElementChild;
    if (!grid) return;
    const measure = () => setColumns(getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length);
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={gridRef}>
      <StaggerContainer stagger={0.12} className="grid grid-cols-1 gap-y-9 md:gap-x-6 md:gap-y-10 md:@min-[640px]/articles:grid-cols-2 md:@min-[1000px]/articles:grid-cols-3 xl:gap-x-8 xl:gap-y-14">
        {articles.map((article, index) => (
          <StaggerItem key={article.slug} index={index % columns} preserveShownOnReconfigure revealOnFocus>
            <ArticleCard article={article} onRead={onRead} />
          </StaggerItem>
        ))}
      </StaggerContainer>
    </div>
  );
}
