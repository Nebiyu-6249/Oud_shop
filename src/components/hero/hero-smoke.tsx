"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/components/astrolabe/use-reduced-motion";

type Box = { x: number; y: number };

/**
 * The canvas the hero's smoke is drawn on. Nothing runs until the browser is
 * idle after the first paint; then the engine is fetched and started. With
 * reduced motion it never loads, and the engraved still drawing stays.
 */
export function HeroSmoke({ emitter, word }: { emitter: Box; word: Box & { h: number } }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (reduced || !canvas || !host) return;
    const beat = host.closest<HTMLElement>("[data-beat]");
    let stop: (() => void) | undefined;
    let cancelled = false;

    const start = async () => {
      const { startSmoke } = await import("./smoke-engine");
      if (cancelled) return;
      stop = startSmoke({
        canvas,
        host,
        emitter,
        word,
        active: () => !beat || beat.hasAttribute("data-active"),
      });
      host.dataset.smoke = "on";
    };

    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => void start(), { timeout: 2500 })
      : window.setTimeout(() => void start(), 1200);
    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      stop?.();
      delete host.dataset.smoke;
    };
    // the layout numbers are constants
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  return <canvas ref={ref} className="hero-smoke" aria-hidden="true" />;
}
