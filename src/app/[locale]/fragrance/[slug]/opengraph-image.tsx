import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { getFragrance } from "@/lib/catalog";
import { flaconSvg } from "@/components/flacon/svg-string";

export const alt = "Engraved drawing of the product, Asturlab, Dubai";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The product's share card: its engraved drawing on the realm's ground, with
 * the name and form. The text is the house's Latin face in every locale: the
 * card is drawn with next/og's bundled font, which has no Arabic glyphs.
 */
export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { slug } = await params;
  const f = await getFragrance(slug);
  const [tForm, tOrigin] = await Promise.all([
    getTranslations({ locale: "en", namespace: "Form" }),
    getTranslations({ locale: "en", namespace: "Origin" }),
  ]);
  const p = f?.realm.palette ?? { base: "#0d0a07", accent: "#b8925a", ink: "#efe4cf" };
  const svg = f ? flaconSvg(f.flaconParams, { ink: p.accent, base: p.base }) : null;
  const line = f ? [tForm(f.form), f.origin ? tOrigin(f.origin) : null].filter(Boolean).join(", ") : "";

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: p.base, color: p.ink }}>
        <div style={{ display: "flex", width: 470, alignItems: "center", justifyContent: "center" }}>
          {svg && (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" width={337} height={540} src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} />
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, paddingRight: 80, borderLeft: `1px solid ${p.accent}55`, paddingLeft: 64 }}>
          <div style={{ fontSize: 26, letterSpacing: 8, color: p.accent }}>ASTURLAB, DUBAI</div>
          <div style={{ fontSize: 76, lineHeight: 1.05, marginTop: 28 }}>{f ? f.nameEn : "Asturlab"}</div>
          {line && <div style={{ fontSize: 34, marginTop: 24, opacity: 0.75 }}>{line}</div>}
        </div>
      </div>
    ),
    size,
  );
}
