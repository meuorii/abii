"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

export function useDashboardWidth(ref: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = (next: number) => setWidth((current) => Math.abs(current - next) < 0.01 ? current : next);
    const measure = () => update(node.getBoundingClientRect().width);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(([entry]) => {
      if (entry) update(entry.contentRect.width);
    });
    observer?.observe(node);
    if (!observer) window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      if (!observer) window.removeEventListener("resize", measure);
    };
  }, [ref]);
  return width;
}
