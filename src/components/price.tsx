import { formatAmount } from "@/lib/money";
import { DIRHAM_PATH, DIRHAM_VIEWBOX } from "./dirham-path";

const SYMBOL_ID = "dirham-sign";

/**
 * The dirham sign's outline, defined once per page (in the root layout) for
 * every price to reference. Takes up no space and is hidden from assistive tech.
 */
export function DirhamSymbolDef() {
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
      <symbol id={SYMBOL_ID} viewBox={DIRHAM_VIEWBOX}>
        <path d={DIRHAM_PATH} fill="currentColor" />
      </symbol>
    </svg>
  );
}

/**
 * A price in dirhams, following the UAE design system for the dirham sign
 * (U+20C3): the sign sits to the left of the number in both languages, at
 * numeral height, in the text colour, never styled on its own. The sign is an
 * SVG, so no font has to load; screen readers hear "AED" instead. Renders on
 * the server or the client alike.
 */
export function Price({ fils, locale, className }: { fils: number; locale: string; className?: string }) {
  return (
    <span dir="ltr" className={`price${className ? ` ${className}` : ""}`}>
      <span className="sr-only">AED </span>
      <svg aria-hidden="true" viewBox={DIRHAM_VIEWBOX} className="price-sign">
        <use href={`#${SYMBOL_ID}`} />
      </svg>
      {formatAmount(fils, locale)}
    </span>
  );
}
