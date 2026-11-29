import { getCollection } from "astro:content";
import { localeKeys } from "../i18n/locales";
import { nestedRoutes } from "../i18n/nested-routes";

const SITE = "https://iwag-replika-rtd.vercel.app";

const pageKeys = [
  "about", "community", "plan-your-visit", "accessibility", "brand", "coc",
  "code-of-conduct", "dealers", "join-iwag-team", "links", "location",
  "participate", "policy", "event-policies", "event-coc", "event-terms",
  "event-privacy", "event-other-policies", "cookies", "copyright",
  "disclaimer", "moderation", "retention", "privacy", "terms", "tnc",
  "ruleset", "updates"
] as const;

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function GET() {
  const paths = new Set<string>([
    "/",
    ...localeKeys.map((locale) => `/${locale}/`),
    ...localeKeys.flatMap((locale) => pageKeys.map((page) => `/${locale}/${page}/`)),
    ...localeKeys.flatMap((locale) => nestedRoutes.map((slug) => `/${locale}/${slug}/`)),
    ...localeKeys.map((locale) => `/${locale}/events/`)
  ]);

  const publishedEvents = await getCollection(
    "events",
    ({ data }) => data.status === "published"
  );

  for (const event of publishedEvents) {
    const [locale, ...slugParts] = event.id.split("/");
    if (localeKeys.includes(locale as (typeof localeKeys)[number]) && slugParts.length > 0) {
      paths.add(`/${locale}/events/${slugParts.join("/")}/`);
    }
  }

  const urls = [...paths]
    .sort()
    .map((path) => `  <url><loc>${escapeXml(new URL(path, SITE).toString())}</loc></url>`)
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    "</urlset>"
  ].join("\n");

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600"
    }
  });
}
