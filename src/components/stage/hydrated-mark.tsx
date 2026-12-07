"use client";

import { useEffect, useRef } from "react";

/**
 * Sets data-hydrated on its parent once React has hydrated the tree it sits
 * in. Code that rewrites server-rendered markup (SplitText on the beat
 * titles) waits for it: the stage runtime is client-only and can mount
 * before the page's own content has hydrated, and touching that markup
 * first makes React report a hydration mismatch.
 */
export function HydratedMark() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    parent.dataset.hydrated = "";
    return () => {
      delete parent.dataset.hydrated;
    };
  }, []);
  return <span ref={ref} hidden />;
}
