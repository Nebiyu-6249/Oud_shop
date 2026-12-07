/**
 * The public origin, for canonical and hreflang links, structured data and
 * OG images. NEXT_PUBLIC_SITE_URL is the source of truth: set it in every
 * deployed environment. Without it, Vercel's production domain, then the
 * local dev server, so links are never relative to a preview host by accident.
 */
export function siteUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return new URL(explicit);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return new URL(`https://${vercel}`);
  return new URL(`http://localhost:${process.env.PORT ?? 3000}`);
}

/** An absolute URL on the public origin. */
export const absoluteUrl = (path: string) => new URL(path, siteUrl()).toString();
