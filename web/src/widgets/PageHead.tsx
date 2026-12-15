import type { WidgetData } from "../content/defineWidget";
import { DEFAULT_LOCALE, htmlLang } from "../content/locales";
import type definition from "../content/widgets/pageHead";
import type { SiteCommon } from "../lib/siteCommon";
import { businessJsonLd, scriptJson } from "../lib/structuredData";

type PageHeadProps = { data?: WidgetData<typeof definition>; common?: Partial<SiteCommon> };

const PageHead = (props: PageHeadProps) => {
  const title = props?.data?.title ?? "Hello Streak";
  const description = props?.data?.description ?? "A Streak.js app";

  // Search engines need absolute URLs: without SITE_URL, no canonical or hreflang links.
  const siteUrl = props?.common?.siteUrl;
  const alternates = siteUrl ? (props?.common?.alternates ?? []) : [];
  const canonical = alternates.find(({ current }) => current);
  const fallback = alternates.find(({ locale }) => locale === DEFAULT_LOCALE);
  // The business from the site settings, for search engines; none without its name.
  const business = businessJsonLd(props?.common?.site, siteUrl);

  return (
    <>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />

      {/* This page's own URL, and the same page in each locale it is in (x-default: the default locale's). */}
      {canonical && <link rel="canonical" href={`${siteUrl}${canonical.href}`} />}
      {alternates.length > 1 &&
        alternates.map(({ locale, href }) => (
          <link key={locale} rel="alternate" hrefLang={htmlLang(locale)} href={`${siteUrl}${href}`} />
        ))}
      {alternates.length > 1 && fallback && (
        <link rel="alternate" hrefLang="x-default" href={`${siteUrl}${fallback.href}`} />
      )}
      {business && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: scriptJson(business) }} />}

      {/*
        No Preload here - tailwind.css is a small, render-blocking stylesheet
        the browser already discovers immediately via the <link> below, so a
        preload hint buys nothing. The one Preload this app uses (the hero
        background image) lives in HelloBanner - the widget that actually
        owns that image, not the shared page head.
      */}
      <link rel="stylesheet" href="/styles/tailwind.css" />
      <link rel="icon" href="/images/streak-logo.svg" type="image/svg+xml" />
    </>
  );
};

export default PageHead;
