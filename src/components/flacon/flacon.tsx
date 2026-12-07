import type { FlaconParams } from "@/lib/flacon";
import { botanical } from "./botanicals";
import { VIEW_H, VIEW_W, buildFlacon } from "./geometry";
import type { Stroke } from "./kit";

function Strokes({ strokes, weight }: { strokes: Stroke[]; weight: number }) {
  return strokes.map((s, i) => (
    <path key={i} d={s.d} pathLength={1} strokeWidth={s.fine ? weight * 0.45 : weight} />
  ));
}

/**
 * An engraved bottle drawn from its parameters. Strokes use the realm accent;
 * the label is filled with the realm base so the botanical reads cleanly.
 */
export function Flacon({
  params,
  id,
  label,
  className,
  smoke,
  viewBox = `0 0 ${VIEW_W} ${VIEW_H}`,
  detail = "full",
}: {
  params: FlaconParams;
  /** Unique per page, used for the clip path id. */
  id: string;
  label: string;
  className?: string;
  /** A burner's engraved smoke; off where the page draws live smoke. */
  smoke?: boolean;
  /** Crop the drawing, e.g. to the burner without the space its smoke rises into. */
  viewBox?: string;
  /**
   * "low" for thumbnails: the main strokes and an empty cartouche, without the
   * hairline hatching and the botanical, which are below a pixel at that size
   * and would only add a few hundred paths to the page.
   */
  detail?: "full" | "low";
}) {
  const built = buildFlacon(params, { smoke });
  const low = detail === "low";
  const f = low ? { ...built, inside: built.inside.filter((s) => !s.fine), outside: built.outside.filter((s) => !s.fine) } : built;
  const clip = `flacon-clip-${id}`;
  const { cartouche: c } = f;
  const scale = c.size / 100;
  return (
    <svg
      viewBox={viewBox}
      // with no label the drawing is decoration beside a name that says it all
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={className}
      data-draw
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <clipPath id={clip}>
          <path d={f.body} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <Strokes strokes={f.inside} weight={1.1} />
      </g>
      <path d={f.body} pathLength={1} strokeWidth={1.6} />
      <Strokes strokes={f.outside} weight={1.2} />
      <path d={c.d} pathLength={1} strokeWidth={1.1} fill="var(--realm-base)" />
      {!low && (
        <g transform={`translate(${c.x - c.size / 2} ${c.y - c.size / 2}) scale(${scale})`}>
          <Strokes strokes={botanical(params.ornament)} weight={1.1 / scale / 1.6} />
        </g>
      )}
    </svg>
  );
}
