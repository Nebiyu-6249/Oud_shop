import { Flacon } from "@/components/flacon/flacon";
import { HeroSmoke } from "./hero-smoke";

/** Where things sit in the hero's box, as fractions of it; the smoke engine uses the same numbers. */
export const HERO_LAYOUT = {
  /** The coal, where smoke leaves the burner. */
  emitter: { x: 0.5, y: 0.545 },
  /** The word's centre and size, as fractions of the box's height. */
  word: { x: 0.5, y: 0.22, h: 0.15 },
} as const;

/**
 * The hero's burner: the engraved mabkhara on its coal, with the word عود
 * engraved in the air above it. That still drawing is what reduced motion,
 * no JavaScript and the first paint all show. Once the page is idle the smoke
 * script takes over the air: live smoke rises from the coal and now and then
 * gathers into the word itself.
 */
export function HeroMabkhara() {
  return (
    <div className="hero-mabkhara" aria-hidden="true">
      <svg viewBox="0 0 300 500" className="hero-word" aria-hidden="true">
        <text
          x={300 * HERO_LAYOUT.word.x}
          y={500 * HERO_LAYOUT.word.y}
          fontSize={500 * HERO_LAYOUT.word.h}
          textAnchor="middle"
          dominantBaseline="central"
          direction="rtl"
        >
          عود
        </text>
      </svg>
      <Flacon
        params={{ kind: "mabkhara", heat: "charcoal", ornament: "agarwood" }}
        id="hero"
        label=""
        smoke={false}
        viewBox="30 120 140 190"
        className="hero-burner"
      />
      <HeroSmoke emitter={HERO_LAYOUT.emitter} word={HERO_LAYOUT.word} />
    </div>
  );
}
