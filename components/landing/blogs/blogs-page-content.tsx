"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { buttonClassNames } from "@/components/ui/button";
import { homepageContentGridClassName } from "../home-layout";
import { LandingNav } from "../landing-nav";
import { LandingFooter } from "../landing-footer";
import { ArticleGrid } from "./article-grid";
import { FeaturedArticle } from "./featured-article";
import { ArticleReaderModal } from "./article-reader-modal";
import { BlogsHero } from "./blogs-hero";
import { categories, featuredArticle, type BlogArticle } from "./blog-data";
import { articleUrl, discoverArticles, loadArticleBody, localArticleEntry, resolveArticle, type ArticleCategory, type LocalArticleEntry, type ReaderState } from "./article-reader-state";

const emptyAction = buttonClassNames({ variant: "outline", className: "w-fit rounded-full" });

export function BlogsPageContent() {
  const [category, setCategory] = useState<ArticleCategory>("All Articles");
  const [reader, setReader] = useState<ReaderState | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const triggerRef = useRef<HTMLAnchorElement | null>(null);
  const categoryRef = useRef<HTMLElement>(null);
  const exploreRef = useRef<HTMLHeadingElement>(null);
  const localEntries = useRef(new Map<string, LocalArticleEntry>());
  const returning = useRef(false);

  const showArticle = useCallback(async (article: BlogArticle) => {
    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    setReader({ article, body: { status: "loading" } });

    const body = await loadArticleBody(article.slug, request.signal);
    if (body && !request.signal.aborted && requestRef.current === request) setReader({ article, body });
  }, []);

  const clearArticle = useCallback(() => {
    requestRef.current?.abort();
    requestRef.current = null;
    setReader(null);
  }, []);

  useEffect(() => {
    function syncFromUrl() {
      returning.current = false;
      const url = new URL(window.location.href);
      const article = resolveArticle(url.searchParams.get("article"));
      if (article) {
        const entry = localArticleEntry(localEntries.current, window.history.state?.abiiBlogEntry, url.href);
        triggerRef.current = entry?.trigger ?? null;
        void showArticle(article);
      } else {
        if (url.searchParams.has("article")) {
          window.history.replaceState(window.history.state, "", articleUrl(url, null));
        }
        clearArticle();
      }
    }

    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => {
      requestRef.current?.abort();
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, [clearArticle, showArticle]);

  useLayoutEffect(() => {
    const index = categoryRef.current;
    const selected = index?.querySelector('[aria-pressed="true"]');
    if (!index || !selected) return;
    const { left } = index.getBoundingClientRect();
    const button = selected.getBoundingClientRect();
    if (button.left < left) index.scrollLeft += button.left - left;
    else if (button.right > left + index.clientWidth) index.scrollLeft += button.right - left - index.clientWidth;
  }, [category]);

  function openArticle(article: BlogArticle, trigger: HTMLAnchorElement) {
    if (requestRef.current || returning.current) return;
    const url = new URL(window.location.href);
    triggerRef.current = trigger;
    if (url.searchParams.get("article") !== article.slug) {
      const next = articleUrl(url, article.slug);
      if (!url.searchParams.has("article")) {
        const marker = crypto.getRandomValues(new Uint32Array(4)).join("-");
        window.history.pushState({ ...window.history.state, abiiBlogEntry: marker }, "", next);
        localEntries.current.set(marker, { href: window.location.href, trigger });
      } else {
        window.history.replaceState(window.history.state, "", next);
      }
    }
    void showArticle(article);
  }

  function dismissArticle() {
    if (!reader || returning.current) return;
    const url = new URL(window.location.href);
    clearArticle();

    if (!url.searchParams.has("article")) return;
    const entry = localArticleEntry(localEntries.current, window.history.state?.abiiBlogEntry, url.href);
    if (entry && url.searchParams.get("article") === reader.article.slug) {
      returning.current = true;
      window.history.back();
    } else {
      window.history.replaceState(window.history.state, "", articleUrl(url, null));
    }
  }

  function restoreArticleFocus() {
    requestAnimationFrame(() => {
      if (requestRef.current || exploreRef.current?.closest('[aria-hidden="true"], [inert]')) return;
      const opener = triggerRef.current;
      const target = opener?.isConnected ? opener : categoryRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? exploreRef.current;
      target?.focus({ preventScroll: true });
      triggerRef.current = null;
    });
  }

  const visibleArticles = discoverArticles(category);
  const count = visibleArticles.length;
  const results = `Showing ${category === "All Articles" && count > 1 ? "all " : ""}${count} ${count === 1 ? "article" : "articles"}.`;

  return (
    <div className="bg-secondary-surface text-foreground">
      <a className="absolute left-4 top-3 z-[70] -translate-y-[180%] bg-surface px-5 py-3 focus:translate-y-0 focus:outline-3 focus:outline-primary" href="#blogs-main">Skip to content</a>
      <LandingNav homepage />
      <main id="blogs-main" tabIndex={-1} className="w-full bg-secondary-surface p-2.5 md:p-4 xl:p-5">
        <BlogsHero />
        <div className="relative z-10 -mt-12 w-full rounded-[28px] bg-background shadow-[0_-12px_32px_rgb(48_38_43_/_7%)] md:-mt-16 md:rounded-[36px] xl:-mt-24 xl:rounded-[48px]">
          <div className={`${homepageContentGridClassName} grid gap-y-14 py-8 [overflow-wrap:anywhere] md:gap-y-20 md:py-12 xl:gap-y-28 xl:py-16`}>
            <FeaturedArticle article={featuredArticle} onRead={openArticle} />
            <section aria-labelledby="explore-title" className="@container/articles min-w-0">
              <ScrollReveal as="header" revealOnFocus>
                <h2 ref={exploreRef} id="explore-title" tabIndex={-1} className="max-w-[24ch] text-[32px] font-bold leading-[1.12] tracking-[-.03em] md:text-[44px] md:leading-[1.08] md:tracking-[-.035em] xl:text-[64px] xl:leading-[1.05] xl:tracking-[-.04em]">
                  A little something for <span className="text-primary">every curious mind.</span>
                </h2>
                <p className="mt-3 max-w-[68ch] text-sm leading-[1.65] text-muted md:mt-4 md:text-base xl:mt-5 xl:text-lg xl:leading-[1.7]">From study techniques to everyday moments, find ideas, inspiration, and stories worth exploring.</p>
              </ScrollReveal>
              <ScrollReveal delay={0.12} revealOnFocus className="mt-6 md:mt-8 xl:mt-10">
                <nav ref={categoryRef} aria-label="Filter articles by category" className="flex min-w-0 gap-5 overflow-x-auto overscroll-x-contain border-b border-border md:gap-6 xl:gap-8">
                  {categories.map((item) => (
                    <button type="button" className="min-h-11 min-w-11 shrink-0 whitespace-nowrap border-b-2 border-transparent text-[13px] font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:font-bold aria-pressed:text-foreground md:text-sm xl:text-[15px]" key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>
                  ))}
                </nav>
                <p role="status" className="mt-3 text-xs text-muted md:mt-4 md:text-[13px] xl:mt-5">{results}</p>
              </ScrollReveal>
              <div className="mt-4 md:mt-5 xl:mt-6">
                {count ? <ArticleGrid articles={visibleArticles} onRead={openArticle} /> : (
                  <div className="grid justify-items-start gap-3">
                    <h3 className="text-[22px] font-semibold">No articles in this category yet.</h3>
                    <p className="text-muted">Explore other categories to find something worth reading.</p>
                    <button type="button" className={emptyAction} onClick={() => {
                      setCategory("All Articles");
                      categoryRef.current?.querySelector("button")?.focus({ preventScroll: true });
                    }}>View all articles</button>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
      <LandingFooter homepage />
      <ArticleReaderModal reader={reader} onDismiss={dismissArticle} onClosed={restoreArticleFocus} onRetry={(article) => void showArticle(article)} />
    </div>
  );
}
