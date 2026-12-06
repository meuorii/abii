import assert from "node:assert/strict";
import { test } from "node:test";
import { articles, categories, featuredArticle } from "../components/landing/blogs/blog-data";
import { articleBodies } from "../components/landing/blogs/article-bodies";
import { articleUrl, discoverArticles, loadArticleBody, localArticleEntry, resolveArticle, validArticleBody } from "../components/landing/blogs/article-reader-state";

test("discovery preserves published order, category counts, and the separate featured story", () => {
  assert.deepEqual(discoverArticles("All Articles"), articles);
  assert.deepEqual(categories.map((category) => discoverArticles(category).length), [12, 3, 3, 3, 3]);
  for (const article of [featuredArticle, ...articles]) {
    assert.equal(resolveArticle(article.slug), article);
    assert.ok(validArticleBody(articleBodies[article.slug]));
  }
  assert.equal(resolveArticle("missing-slug"), undefined);
});

test("article URL changes preserve unrelated parameters and the hash", () => {
  const initial = new URL("https://abii.example/blogs?source=journal&tag=one&tag=two#explore-title");
  const href = articleUrl(initial, featuredArticle.slug);
  assert.equal(href, "/blogs?source=journal&tag=one&tag=two&article=why-rereading-isnt-enough#explore-title");
  assert.equal(articleUrl(new URL(href, initial), null), initial.pathname + initial.search + initial.hash);
  assert.equal(articleUrl(new URL("/blogs?article=&source=journal#explore-title", initial), null), "/blogs?source=journal#explore-title");
});

test("a persisted marker alone never verifies a local Back destination", () => {
  const href = "https://abii.example/blogs?article=why-rereading-isnt-enough";
  const entry = { href, trigger: {} as HTMLAnchorElement };
  const entries = new Map([["local", entry]]);
  assert.equal(localArticleEntry(entries, "local", href), entry);
  assert.equal(localArticleEntry(new Map(), "local", href), undefined);
  assert.equal(localArticleEntry(entries, "local", href + "#different"), undefined);
  assert.equal(localArticleEntry(entries, undefined, href), undefined);
});

test("empty or malformed content is rejected, including a missing article body", async () => {
  for (const value of [undefined, [], [null], [{ type: "quote", text: "Invalid" }], [{ type: "paragraph", text: " " }]]) {
    assert.equal(validArticleBody(value), false);
  }
  const request = new AbortController();
  assert.deepEqual(await loadArticleBody("missing-slug", request.signal), { status: "error", reason: "content" });
});

test("a same-slug retry ignores the obsolete attempt", async () => {
  const oldRequest = new AbortController();
  const oldLoad = loadArticleBody(featuredArticle.slug, oldRequest.signal);
  oldRequest.abort();
  const retry = new AbortController();
  const body = await loadArticleBody(featuredArticle.slug, retry.signal);
  assert.equal(await oldLoad, undefined);
  assert.deepEqual(body, { status: "success", blocks: articleBodies[featuredArticle.slug] });
});
