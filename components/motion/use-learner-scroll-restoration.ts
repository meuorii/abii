"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

/** The learner's main element owns scrolling independently of the document. */
export function useLearnerScrollRestoration(rootRef: RefObject<HTMLElement | null>, pathname: string) {
  const currentPath = useRef(pathname);
  const positions = useRef(new Map<string, number>());
  const traversal = useRef<string | null>(null);
  const cancelRestore = useRef<(() => void) | undefined>(undefined);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const save = () => positions.current.set(currentPath.current, root.scrollTop);
    const onPop = () => { save(); traversal.current = window.location.pathname; };
    root.addEventListener("scroll", save, { passive: true });
    root.addEventListener("click", save, true);
    window.addEventListener("popstate", onPop);
    return () => {
      root.removeEventListener("scroll", save);
      root.removeEventListener("click", save, true);
      window.removeEventListener("popstate", onPop);
      cancelRestore.current?.();
    };
  }, [rootRef]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (currentPath.current === pathname) return;
    cancelRestore.current?.();
    currentPath.current = pathname;
    const target = traversal.current === pathname ? positions.current.get(pathname) ?? 0 : 0;
    traversal.current = null;
    root.scrollTop = target;
    if (!target || root.scrollTop >= target || typeof ResizeObserver === "undefined") {
      return;
    }

    // A loading boundary may temporarily be shorter than the saved position.
    // Retry as its content grows, until the position is reachable or the user acts.
    const observer = new ResizeObserver(() => {
      root.scrollTop = target;
      if (root.scrollTop >= target) finish();
    });
    const stop = () => {
      observer.disconnect();
      window.clearTimeout(timeout);
      root.removeEventListener("wheel", finish);
      root.removeEventListener("touchstart", finish);
      root.removeEventListener("pointerdown", finish);
      root.removeEventListener("keydown", finish);
      cancelRestore.current = undefined;
    };
    const finish = () => { stop(); };
    const timeout = window.setTimeout(finish, 1500);
    cancelRestore.current = stop;
    if (root.firstElementChild) observer.observe(root.firstElementChild);
    root.addEventListener("wheel", finish, { passive: true });
    root.addEventListener("touchstart", finish, { passive: true });
    root.addEventListener("pointerdown", finish);
    root.addEventListener("keydown", finish);
    return stop;
  }, [pathname, rootRef]);
}
