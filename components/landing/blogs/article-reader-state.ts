import type { MouseEvent } from "react";
import { articles, featuredArticle, type BlogArticle, type BlogCategory } from "./blog-data";
import type { ArticleBlock } from "./article-bodies";

export type ArticleCategory = "All Articles" | BlogCategory;
export type ArticleBody =
  | { status: "loading" }
  | { status: "success"; blocks: ArticleBlock[] }
  | { status: "error"; reason: "module" | "content" };

export type ReaderState = { article: BlogArticle; body: ArticleBody };
export type ReadArticle = (article: BlogArticle, trigger: HTMLAnchorElement) => void;
export type LocalArticleEntry = { href: string; trigger: HTMLAnchorElement };

export function localArticleEntry(entries: ReadonlyMap<string, LocalArticleEntry>, marker: unknown, href: string) {
  const entry = typeof marker === "string" ? entries.get(marker) : undefined;
  return entry?.href === href ? entry : undefined;
}

export function discoverArticles(category: ArticleCategory) {
  return articles.filter((article) => article.status === "published" &&
    (category === "All Articles" || article.category === category));
}

export function resolveArticle(slug: string | null) {
  const article = slug === featuredArticle.slug ? featuredArticle : articles.find((item) => item.slug === slug);
  return article?.status === "published" ? article : undefined;
}

export function articleUrl(url: URL, slug: string | null) {
  const next = new URL(url);
  if (slug === null) next.searchParams.delete("article");
  else next.searchParams.set("article", slug);
  return `${next.pathname}${next.search}${next.hash}`;
}

export function readArticle(event: MouseEvent<HTMLAnchorElement>, article: BlogArticle, onRead: ReadArticle) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  onRead(article, event.currentTarget);
}

export function validArticleBody(blocks: unknown): blocks is ArticleBlock[] {
  return Array.isArray(blocks) && blocks.length > 0 && blocks.every((block: ArticleBlock | null) =>
    block && (block.type === "heading" || block.type === "paragraph") &&
    typeof block.text === "string" && block.text.trim().length > 0);
}

export async function loadArticleBody(slug: string, signal: AbortSignal): Promise<ArticleBody | undefined> {
  let body: ArticleBody;
  try {
    const { articleBodies } = await import("./article-bodies");
    const blocks = articleBodies[slug];
    body = validArticleBody(blocks) ? { status: "success", blocks } : { status: "error", reason: "content" };
  } catch {
    body = { status: "error", reason: "module" };
  }
  if (!signal.aborted) return body;
}
