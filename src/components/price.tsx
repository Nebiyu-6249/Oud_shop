"use client";

import { DirhamSymbol } from "dirham/react";
import { formatAmount } from "@/lib/money";

/**
 * A price in dirhams, following the UAE design system for the dirham sign
 * (U+20C3): the sign sits to the left of the number in both languages, at
 * numeral height, in the text colour, never styled on its own. The sign is an
 * SVG, so no font has to load; screen readers hear "AED" instead.
 *
 * A client component only because the package's module also exports hooks;
 * it renders on the server like any other.
 */
export function Price({ fils, locale, className }: { fils: number; locale: string; className?: string }) {
  return (
    <span dir="ltr" className={`price${className ? ` ${className}` : ""}`}>
      <span className="sr-only">AED </span>
      <DirhamSymbol aria-hidden="true" role="presentation" className="price-sign" />
      {formatAmount(fils, locale)}
    </span>
  );
}
