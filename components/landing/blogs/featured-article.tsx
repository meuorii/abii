import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import type { BlogArticle } from "./blog-data";
import { readArticle, type ReadArticle } from "./article-reader-state";

export function FeaturedArticle({ article, onRead }: { article: BlogArticle; onRead: ReadArticle }) {
  const href = `/blogs?article=${encodeURIComponent(article.slug)}`;
  return (
    <article className="@container/featured min-w-0" aria-labelledby="featured-title">
      <ScrollReveal as="header">
        <p className="text-[13px] font-semibold text-primary md:text-sm xl:text-base">Featured Article</p>
        <h2 id="featured-title" className="mt-4 max-w-[26ch] text-[32px] font-bold leading-[1.12] tracking-[-.03em] md:mt-5 md:text-[48px] md:leading-[1.08] md:tracking-[-.035em] xl:mt-6 xl:text-[64px] xl:leading-[1.05] xl:tracking-[-.04em]">{article.title}</h2>
      </ScrollReveal>
      <ScrollReveal preset="image" revealOnFocus className="mt-6 md:mt-8 xl:mt-10">
        <a href={href} onClick={(event) => readArticle(event, article, onRead)} aria-label={`Open featured photograph and read ${article.title}`} className="block overflow-hidden rounded-xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary md:rounded-[14px] xl:rounded-2xl">
          <Image src={article.image} alt={article.imageAlt} width={article.width} height={article.height} sizes="(width < 768px) calc(100vw - 60px), (width < 1280px) calc(100vw - 96px), (width < 1640px) calc(100vw - 40px - clamp(96px,10vw,160px)), 1440px" className="block aspect-[5/4] h-auto w-full object-cover object-[center_65%] md:aspect-[16/10]" />
        </a>
      </ScrollReveal>
      <ScrollReveal revealOnFocus className="mt-5 grid items-end gap-3 md:mt-6 md:gap-4 xl:mt-7 @min-[52rem]/featured:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
        <div>
          <p className="text-xs font-semibold text-primary xl:text-[13px]">{article.category}</p>
          <p className="mt-2 max-w-[68ch] text-[15px] leading-[1.65] text-muted md:mt-2.5 md:text-base xl:mt-3 xl:text-lg xl:leading-[1.7]">{article.excerpt}</p>
        </div>
        <a href={href} onClick={(event) => readArticle(event, article, onRead)} aria-label={`Read Article: ${article.title}`} className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:text-primary-hover hover:underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary xl:text-[15px] @min-[52rem]/featured:justify-self-end">
          Read Article <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
        </a>
      </ScrollReveal>
    </article>
  );
}
