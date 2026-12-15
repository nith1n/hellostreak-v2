import { WidgetPlaceholder } from "streak-forge/components";
import { DEFAULT_LOCALE, dirOf, htmlLang } from "../content/locales";
import { integrations } from "../integrations/config";
import { consentModeScript } from "../integrations/consent";
import type { ListPageMetadata } from "../lib/listPageSitemap";

// Streak renders the layout with the sitemap entry's metadata as props:
// metadata.widgets is the page's widget list, in order (see `bun run sitemap`), and metadata.locale
// sets the page's language and text direction.
// Every page uses it: the pages in code and the pages made in the CMS.
// The nav is fixed over the top of the page, made to sit on a banner: a page that starts with
// anything else gets a dark strip the nav's height, so the nav stays readable and covers nothing.
const startsWithBanner = (props: Partial<ListPageMetadata>) => props?.widgets?.[0]?.type === "HelloBanner";

const ListPageLayout = (props: Partial<ListPageMetadata>) => (
  <html dir={dirOf(props?.locale ?? DEFAULT_LOCALE)} lang={htmlLang(props?.locale ?? DEFAULT_LOCALE)}>
    <head>
      {/*
        With the cookie banner: Google tags start denied, before any of them loads (Consent Mode v2).
        Here and not in PageHead: Streak moves a widget's <script> to the end of the body.
      */}
      {integrations().consent.banner && <script dangerouslySetInnerHTML={{ __html: consentModeScript() }} />}
      <WidgetPlaceholder id="PageHead" type="PageHead" />
    </head>
    {/* Dark, like the banner, nav and footer: no white flash while a page loads. */}
    <body className="bg-slate-900 text-gray-900 antialiased">
      <WidgetPlaceholder id="HelloNav" type="HelloNav" />
      {!startsWithBanner(props) && <div aria-hidden="true" className="h-16" />}
      {(props?.widgets ?? []).map(({ id, type }) => (
        <WidgetPlaceholder id={id} type={type} />
      ))}
      <WidgetPlaceholder id="HelloFooter" type="HelloFooter" />
      <WidgetPlaceholder id="CookieConsent" type="CookieConsent" />
    </body>
  </html>
);

export default ListPageLayout;
