"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useContext, useRef, type ReactNode } from "react";
import { LearnerRouteContext } from "@/components/motion/learner-motion-context";
import { useLearnerEntrance } from "@/components/motion/learner-hero-entrance";

type Crumb = { label: string; href?: string; onClick?: () => void };

export function LearnerNavigation({ items, back, action, single = false }: { items: Crumb[]; back: { label: string; href?: string; onClick?: () => void; disabled?: boolean }; action?: ReactNode; single?: boolean }) {
  const route = useContext(LearnerRouteContext);
  const nav = useRef<HTMLElement>(null);
  useLearnerEntrance(nav, "navigation", true, null);
  const backClass = "inline-flex min-h-11 min-w-11 items-center justify-center rounded text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover";
  return <nav ref={nav} aria-label="Breadcrumb" className={`${route === null ? "abii-enter abii-enter-1" : ""} flex min-w-0 items-center gap-2 text-xs sm:text-sm`}>
    {back.href ? <Link href={back.href} aria-label={`Back to ${back.label}`} className={`${backClass} sm:hidden`}><ChevronLeft aria-hidden="true" className="size-5" /></Link> : <button type="button" onClick={back.onClick} disabled={back.disabled} aria-label={`Back to ${back.label}`} className={`${backClass} sm:hidden disabled:opacity-50`}><ChevronLeft aria-hidden="true" className="size-5" /></button>}
    <ol className="hidden min-w-0 flex-wrap items-center gap-2 sm:flex">{items.map((item, index) => <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-2">{index > 0 && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />}{item.onClick ? <button type="button" onClick={item.onClick} className="min-w-0 break-words rounded font-medium text-muted hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">{item.label}</button> : item.href ? <Link href={item.href} className="min-w-0 break-words rounded font-medium text-muted hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-hover">{single && <ChevronLeft aria-hidden="true" className="mr-1 inline size-5" />}{item.label}</Link> : <span aria-current={index === items.length - 1 ? "page" : undefined} className="min-w-0 break-words font-semibold text-foreground">{item.label}</span>}</li>)}</ol>
    {action && <div className="ml-auto shrink-0">{action}</div>}
  </nav>;
}
