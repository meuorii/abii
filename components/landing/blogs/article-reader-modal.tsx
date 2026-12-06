"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type MouseEvent } from "react";
import { buttonClassNames } from "@/components/ui/button";
import type { BlogArticle } from "./blog-data";
import type { ReaderState } from "./article-reader-state";
import styles from "./article-reader-modal.module.css";

const skeletonWidths = ["100%", "96%", "78%", "100%", "93%", "98%", "64%"];
const retryClass = buttonClassNames({ variant: "primary", className: "rounded-full" });
const closeClass = buttonClassNames({ variant: "outline", className: "rounded-full" });

export function ArticleReaderModal({ reader, onDismiss, onClosed, onRetry }: {
  reader: ReaderState | null;
  onDismiss: () => void;
  onClosed: () => void;
  onRetry: (article: BlogArticle) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const releaseScroll = useRef<(() => void) | null>(null);
  const backdropPressed = useRef(false);
  const titleId = useId();
  const slug = reader?.article.slug;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    return () => {
      if (dialog.open) dialog.close();
      releaseScroll.current?.();
      releaseScroll.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!slug) {
      if (dialog.open) dialog.close();
      return;
    }
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    if (dialog.open) return;

    backdropPressed.current = false;
    dialog.showModal();
    if (!releaseScroll.current) {
      // The landing drawer owns body overflow. The reader locks the root so the two releases are independent.
      const root = document.documentElement;
      const alreadyLocked = root.classList.contains(styles.readerPageLocked);
      root.classList.add(styles.readerPageLocked);
      releaseScroll.current = () => {
        if (!alreadyLocked) root.classList.remove(styles.readerPageLocked);
      };
    }
  }, [slug]);

  function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return false;
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.readerDialog}
      aria-labelledby={reader ? titleId : undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape" || event.key === "Tab") event.stopPropagation();
      }}
      onClose={(event) => {
        if (event.currentTarget.open) return;
        releaseScroll.current?.();
        releaseScroll.current = null;
        if (reader) onDismiss();
        onClosed();
      }}
      onPointerDown={(event) => { backdropPressed.current = isBackdrop(event); }}
      onClick={(event) => {
        if (backdropPressed.current && isBackdrop(event)) event.currentTarget.close();
        backdropPressed.current = false;
      }}
    >
      {reader && (
        <>
          <div className={styles.readerToolbar}>
            <span className={styles.readerBrand}>ABII JOURNAL</span>
            <span className={styles.readerMastheadNote} aria-hidden="true">Ideas for better learning</span>
            <button type="button" className={styles.readerClose} aria-label="Close article" onClick={() => dialogRef.current?.close()}>
              <X aria-hidden="true" />
            </button>
          </div>
          <div className={styles.readerScroll} ref={scrollRef} tabIndex={0} role="region" aria-label="Article reading area">
            <article className={styles.readerArticle} aria-labelledby={titleId}>
              <div className={styles.readerImage}>
                <Image src={reader.article.image} alt={reader.article.imageAlt} width={reader.article.width} height={reader.article.height}
                  sizes="(width < 768px) calc(100vw - 40px), (width < 992px) calc(100vw - 96px), (width < 1280px) 896px, 960px" loading="eager" />
              </div>
              <header className={styles.readerHeader}>
                <p className={styles.readerCategory}>{reader.article.category}</p>
                <h2 id={titleId}>{reader.article.title}</h2>
                <p className={styles.readerExcerpt}>{reader.article.excerpt}</p>
              </header>
              {reader.body.status === "loading" && <p role="status" className="sr-only">Opening the article…</p>}
              <div className={styles.readerBody} aria-busy={reader.body.status === "loading"}>
                {reader.body.status === "loading" && (
                  <div aria-hidden="true" className={styles.readerSkeleton}>
                    {skeletonWidths.map((width, index) => <span key={index} style={{ width }} />)}
                  </div>
                )}
                {reader.body.status === "error" && (
                  <div>
                    <div role="alert">
                      <h3>This article couldn&apos;t load.</h3>
                      <p>Something interrupted the reading experience. Please try again.</p>
                      {reader.body.reason === "module" && <p>If the problem continues, reload this page to request the article again.</p>}
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button type="button" className={retryClass} onClick={() => {
                        scrollRef.current?.focus({ preventScroll: true });
                        onRetry(reader.article);
                      }}>Try again</button>
                      <button type="button" className={closeClass} onClick={() => dialogRef.current?.close()}>Close article</button>
                    </div>
                  </div>
                )}
                {reader.body.status === "success" && reader.body.blocks.map((block, index) => block.type === "heading"
                  ? <h3 key={index}>{block.text}</h3>
                  : <p key={index}>{block.text}</p>)}
              </div>
              {reader.body.status === "success" && <footer className={styles.readerEnd}><span aria-hidden="true" /><p>End of article</p><span aria-hidden="true" /></footer>}
            </article>
          </div>
        </>
      )}
    </dialog>
  );
}
