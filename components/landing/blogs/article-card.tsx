import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { BlogArticle } from "./blog-data";
import { readArticle, type ReadArticle } from "./article-reader-state";

export function ArticleCard({ article, onRead }: { article: BlogArticle; onRead: ReadArticle }) {
  return (
    <article className="min-w-0">
      <a href={`/blogs?article=${encodeURIComponent(article.slug)}`} onClick={(event) => readArticle(event, article, onRead)} aria-labelledby={`read-${article.slug} title-${article.slug}`} className="group block focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary">
        <Image src={article.image} alt={article.imageAlt} width={article.width} height={article.height} sizes="(width < 768px) calc(100vw - 60px), (width < 1096px) calc((100vw - 120px) / 2), (width < 1280px) calc((100vw - 144px) / 3), (width < 1640px) calc((100vw - 104px - clamp(96px,10vw,160px)) / 3), 459px" className="block aspect-[5/4] h-auto w-full rounded-[10px] object-cover md:rounded-xl" />
        <p className="mt-3.5 text-xs font-semibold text-primary md:mt-4 xl:mt-5 xl:text-[13px]">{article.category}</p>
        <h3 id={`title-${article.slug}`} className="mt-2 text-[22px] font-semibold leading-[1.28] tracking-[-.025em] md:text-2xl xl:mt-2.5 xl:text-[28px]">{article.title}</h3>
        <p className="mt-2 text-sm leading-[1.65] text-muted md:mt-2.5 md:text-[15px] xl:mt-3 xl:text-base xl:leading-[1.7]">{article.excerpt}</p>
        <span id={`read-${article.slug}`} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary underline-offset-4 group-hover:text-primary-hover group-hover:underline group-focus-visible:underline md:mt-3.5 xl:mt-4 xl:text-[15px]">Read Article <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" /></span>
      </a>
    </article>
  );
}
