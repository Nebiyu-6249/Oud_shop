import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import * as rootParams from "next/root-params";
import { Link } from "@/i18n/navigation";
import { getRealms } from "@/lib/catalog";
import { paletteStyle } from "@/lib/palette";
import { BEAT_WINDOW as WINDOW, type BeatLabel, BEATS, REALM_LABEL, SCRIM_BEATS } from "@/lib/sequence";
import { scrimCss } from "@/lib/contrast";
import { FragranceCard } from "@/components/realm/fragrance-card";
import { AstrolabeStatic } from "@/components/astrolabe/astrolabe-static";
import { buildModel } from "@/components/astrolabe/model";
import { getFinderData } from "@/lib/finder-data";
import { alternates } from "@/i18n/alternates";
import { HydratedMark } from "@/components/stage/hydrated-mark";
import { Flacon } from "@/components/flacon/flacon";
import { Price } from "@/components/price";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: alternates(await rootParams.locale()) };
}

const firstSentence = (s: string) => s.split(/(?<=[.!?۔])\s/)[0];
/** The first sentence, then the rest. */
const splitFirst = (s: string) => {
  const first = firstSentence(s);
  const rest = s.slice(first.length).trim();
  return rest ? [first, rest] : [first];
};

export default async function HomePage() {
  const locale = await rootParams.locale();
  const ar = locale === "ar";
  const t = await getTranslations("Home");
  const tFinder = await getTranslations("Finder");
  const tForm = await getTranslations("Form");
  const [realms, { labels }] = await Promise.all([getRealms(), getFinderData(locale)]);
  const realmFor = (label: string) => realms.find((r) => REALM_LABEL[r.slug] === label);

  const beatStyle = (label: BeatLabel) =>
    ({ "--a": WINDOW[label][0], "--b": WINDOW[label][1] }) as CSSProperties;
  const beatData = (label: BeatLabel) => ({ "data-a": WINDOW[label][0], "data-b": WINDOW[label][1] });

  return (
    <main id="main" data-stage-window>
      {/*
        The title sequence: 700vh of scroll scrub the master timeline. The 3D
        stage is fixed behind this section; the overlays below are real text,
        each shown while the camera holds on its beat.
      */}
      <section id="sequence" aria-label={t("sequenceLabel")} className="relative" style={{ height: "700vh" }}>
        <HydratedMark />
        <div className="sticky top-0 h-dvh overflow-hidden">
          {/* Until the stage loads: the engraved band, drawn as server-rendered line work. */}
          <div aria-hidden className="stage-poster absolute inset-0 text-realm-accent">
            <AstrolabeStatic
              model={buildModel(labels)}
              className="absolute top-[18%] start-[8%] aspect-square w-[220vmax] max-w-none opacity-60"
            />
          </div>

          {BEATS.map(({ label }) => {
            if (label === "rim") {
              return (
                <div key={label} data-beat={label} data-active {...beatData(label)} className="beat absolute inset-0 flex items-center" style={beatStyle(label)}>
                  <div className="mx-auto w-full max-w-7xl px-5 sm:px-10">
                    <div className="max-w-2xl">
                      <p className="font-display text-sm tracking-[0.25em] text-realm-accent uppercase">{t("eyebrow")}</p>
                      {/* the H1 is the page's largest element (its LCP): the line below is two short paragraphs, never one big one */}
                      <h1 className="font-display mt-4 text-5xl leading-[1.05] sm:text-7xl">{t("heroTitle")}</h1>
                      {splitFirst(t("heroBody")).map((part, i) => (
                        <p key={i} className={`${i ? "mt-2" : "mt-6"} max-w-xl text-base leading-relaxed text-realm-ink/90 sm:text-xl`}>
                          {part}
                        </p>
                      ))}
                      <div className="mt-8 flex flex-wrap items-center gap-4">
                        <Link
                          href="/shop"
                          className="font-display inline-block bg-realm-accent px-7 py-3 text-lg tracking-[0.08em] text-night hover:bg-realm-ink"
                        >
                          {t("shopCta")}
                        </Link>
                        <Link
                          href="/finder"
                          className="font-display rule inline-block border px-7 py-3 text-lg tracking-[0.08em] text-realm-accent hover:border-realm-accent"
                        >
                          {t("finderCta")}
                        </Link>
                      </div>
                      <p className="mt-8 text-sm text-realm-ink/65">{t("scrollHint")}</p>
                    </div>
                  </div>
                </div>
              );
            }
            const realm = realmFor(label);
            const title =
              label === "descent" ? t("descentTitle") : label === "ascent" ? t("ascentTitle") : ar ? realm!.nameAr : realm!.nameEn;
            const line =
              label === "descent"
                ? t("descentLine")
                : label === "ascent"
                  ? null
                  : firstSentence(ar ? realm!.storyAr : realm!.storyEn);
            const scrim = SCRIM_BEATS.includes(label);
            return (
              <div
                key={label}
                data-beat={label}
                {...beatData(label)}
                className={`beat absolute inset-0 flex ${label === "ascent" ? "items-end justify-center pb-[12vh]" : "items-end pb-[10vh]"}`}
                style={beatStyle(label)}
              >
                <div
                  className={`mx-auto w-full px-5 sm:px-10 ${label === "ascent" ? "max-w-xl border border-realm-accent/40 bg-night/85 py-8 text-center" : "max-w-7xl"}`}
                >
                  {/* the scrim sits under the text and over the canvas, and ends just past the text's far edge */}
                  <div className={scrim ? "relative isolate w-fit max-w-2xl" : undefined}>
                    {scrim && (
                      <div aria-hidden className="beat-scrim" style={{ "--scrim": scrimCss() } as CSSProperties} />
                    )}
                    <h2 data-engrave className="font-display text-4xl text-realm-accent sm:text-6xl">
                      {title}
                    </h2>
                    {realm && (
                      <p className="font-display mt-2 text-lg tracking-[0.06em] text-realm-ink sm:text-xl">
                        {ar ? realm.taglineAr : realm.taglineEn}
                      </p>
                    )}
                    {line && (
                      <p data-engrave-line className="mt-4 max-w-xl text-lg leading-relaxed text-realm-ink/90 sm:text-xl">
                        {line}
                      </p>
                    )}
                    {realm && (
                      <>
                        {/* what the realm sells: up to three, oud first, each a link to its page */}
                        <ul className="mt-5 grid max-w-xl grid-cols-3 gap-3 sm:gap-5">
                          {realm.fragrances.slice(0, 3).map((f) => (
                            <li key={f.slug}>
                              <Link href={`/fragrance/${f.slug}`} className="beat-link group flex h-full flex-col items-start">
                                <Flacon params={f.flaconParams} id={`rail-${f.slug}`} label="" className="h-16 w-auto text-realm-accent sm:h-20" />
                                <span className="mt-2 text-sm leading-snug group-hover:text-realm-accent group-hover:underline sm:text-base">
                                  {ar ? f.nameAr : f.nameEn}
                                </span>
                                <span className="text-xs text-realm-ink/75 sm:text-sm">{tForm(f.form)}</span>
                                <Price fils={f.fromFils} locale={locale} className="mt-auto pt-1 text-sm sm:text-base" />
                              </Link>
                            </li>
                          ))}
                        </ul>
                        <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                          <Link
                            href={`/shop?realm=${realm.slug}`}
                            className="beat-link inline-block text-base text-realm-accent underline underline-offset-4"
                          >
                            {t("shopRealm")}
                          </Link>
                          <Link
                            href={`/realms/${realm.slug}`}
                            className="beat-link inline-block text-base text-realm-accent underline underline-offset-4"
                          >
                            {t("visitRealm")}
                          </Link>
                        </p>
                      </>
                    )}
                    {label === "ascent" && (
                      <Link
                        href="/finder"
                        className="beat-link rule font-display mt-8 inline-block border px-8 py-3 text-xl tracking-[0.1em] text-realm-accent hover:border-realm-accent"
                      >
                        {t("ascentCta")}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="featured-heading" className="relative bg-night">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-10">
          <h2 id="featured-heading" className="font-display mb-8 text-sm tracking-[0.25em] text-realm-accent uppercase">
            {t("featuredHeading")}
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {realms.map((r) => (
              <li key={r.slug} style={paletteStyle(r.palette) as CSSProperties} className="bg-realm-base text-realm-ink">
                <FragranceCard f={r.fragrances[0]} locale={locale} />
              </li>
            ))}
          </ul>
          <p className="mt-10">
            <Link href="/finder" className="text-realm-accent underline underline-offset-4">
              {tFinder("cta")}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
