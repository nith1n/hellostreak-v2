// Data every page shares: the header and footer in the page's locale, from CommonHandler, else
// their content in code, with links to the locale's pages, and the locale.
import { footer, footerDefinition, type FooterContent, type FooterData } from "../content/footer";
import { header, headerDefinition, type HeaderContent, type HeaderData } from "../content/header";
import { DEFAULT_LOCALE, type Locale } from "../content/locales";
import { localize } from "../content/localize";
import { localizeLinks, type SitePage } from "../content/localizeLinks";
import { codeSitePages } from "../content/pages";
import type { Fields } from "../content/defineWidget";

/** What CommonHandler returns: the header and footer with every locale's values, and the site's pages. */
export interface CommonData {
  header?: HeaderContent;
  footer?: FooterContent;
  pages?: SitePage[];
}

/** The site's pages from CommonHandler, else the pages in code. */
export const sitePagesOf = (common?: CommonData) => common?.pages ?? codeSitePages();

const inLocale = (fields: Fields, content: object, locale: Locale, pages: SitePage[]) =>
  localizeLinks(fields, localize(fields, content, locale), locale, pages);

export const siteCommon = (common?: CommonData, locale: Locale = DEFAULT_LOCALE) => ({
  header: inLocale(headerDefinition.fields, common?.header ?? header, locale, sitePagesOf(common)) as HeaderData,
  footer: inLocale(footerDefinition.fields, common?.footer ?? footer, locale, sitePagesOf(common)) as FooterData,
  year: new Date().getFullYear(),
  locale,
});

export type SiteCommon = ReturnType<typeof siteCommon>;
