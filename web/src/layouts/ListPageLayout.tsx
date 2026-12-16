import { WidgetPlaceholder } from "streak-forge/components";
import { DEFAULT_LOCALE, dirOf, htmlLang } from "../content/locales";
import { localize } from "../content/localize";
import { siteDefinition, type SiteData } from "../content/site";
import { integrations } from "../integrations/config";
import { consentModeScript } from "../integrations/consent";
import type { ListPageMetadata } from "../lib/listPageSitemap";
import { siteUrl } from "../lib/siteCommon";
import { businessJsonLd, scriptJson } from "../lib/structuredData";
import { getSite } from "../source";

// Streak renders the layout with the sitemap entry's metadata as props:
// metadata.widgets is the page's widget list, in order (see `bun run sitemap`), and metadata.locale
// sets the page's language and text direction.
// Every page uses it: the pages in code and the pages made in the CMS.
// The nav is fixed over the top of the page, made to sit on a banner: a page that starts with
// anything else gets a dark strip the nav's height, so the nav stays readable and covers nothing.
const startsWithBanner = (props: Partial<ListPageMetadata>) => props?.widgets?.[0]?.type === "HelloBanner";

// Scripts that aren't Scripts go here, not in a widget: Streak takes every <script> out of a
// widget's HTML, moving one with an id to the end of the body (as JavaScript) and dropping the rest.
// The layout doesn't get the handler's data, so it reads the site settings itself.
const ListPageLayout = async (props: Partial<ListPageMetadata>) => {
  const locale = props?.locale ?? DEFAULT_LOCALE;
  // The business from the site settings, for search engines; none without its name.
  const business = businessJsonLd(localize(siteDefinition.fields, await getSite(), locale) as SiteData, siteUrl());

  return (
    <html dir={dirOf(locale)} lang={htmlLang(locale)}>
      <head>
        {/* With the cookie banner: Google tags start denied, before any of them loads (Consent Mode v2). */}
        {integrations().consent.banner && <script dangerouslySetInnerHTML={{ __html: consentModeScript() }} />}
        <WidgetPlaceholder id="PageHead" type="PageHead" />
        {business && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: scriptJson(business) }} />}
      </head>
      {/* Dark, like the banner, nav and footer: no white flash while a page loads. */}
      <body className="bg-slate-900 text-gray-900 antialiased">
        <WidgetPlaceholder id="HelloNav" type="HelloNav" />
        {!startsWithBanner(props) && <div aria-hidden="true" className="h-16" />}
        {/* The page's own widgets are its main content: one main landmark, between the nav and the footer. */}
        <main>
          {(props?.widgets ?? []).map(({ id, type }) => (
            <WidgetPlaceholder id={id} type={type} />
          ))}
        </main>
        <WidgetPlaceholder id="HelloFooter" type="HelloFooter" />
        <WidgetPlaceholder id="CookieConsent" type="CookieConsent" />
        <WidgetPlaceholder id="WhatsAppButton" type="WhatsAppButton" />
      </body>
    </html>
  );
};

export default ListPageLayout;
