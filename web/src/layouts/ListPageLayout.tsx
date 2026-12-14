import { WidgetPlaceholder } from "streak-forge/components";
import { DEFAULT_LOCALE, dirOf, htmlLang } from "../content/locales";
import type { ListPageMetadata } from "../lib/listPageSitemap";

// Streak renders the layout with the sitemap entry's metadata as props:
// metadata.widgets is the page's widget list, in order (see `bun run sitemap`), and metadata.locale
// sets the page's language and text direction.
// Every page uses it: the pages in code and the pages made in the CMS.
const ListPageLayout = (props: Partial<ListPageMetadata>) => (
  <html dir={dirOf(props?.locale ?? DEFAULT_LOCALE)} lang={htmlLang(props?.locale ?? DEFAULT_LOCALE)}>
    <head>
      <WidgetPlaceholder id="PageHead" type="PageHead" />
    </head>
    {/* Dark, like the banner, nav and footer: no white flash while a page loads. */}
    <body className="bg-slate-900 text-gray-900 antialiased">
      <WidgetPlaceholder id="HelloNav" type="HelloNav" />
      {(props?.widgets ?? []).map(({ id, type }) => (
        <WidgetPlaceholder id={id} type={type} />
      ))}
      <WidgetPlaceholder id="HelloFooter" type="HelloFooter" />
    </body>
  </html>
);

export default ListPageLayout;
