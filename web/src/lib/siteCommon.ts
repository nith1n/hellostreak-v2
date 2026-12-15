// Data every page shares: the header, footer, UI strings and site settings in the page's locale, from
// CommonHandler, else their content in code, with links to the locale's pages; the locale; the page in each of its
// locales (for a language switcher and hreflang); the site's address (SITE_URL); and the third-party
// services set up in env (src/integrations/config.ts).
import { footer, footerDefinition, type FooterContent, type FooterData } from "../content/footer";
import { header, headerDefinition, type HeaderContent, type HeaderData } from "../content/header";
import { DEFAULT_LOCALE, localeLabel, localePath, type Locale } from "../content/locales";
import { localize } from "../content/localize";
import { site, siteDefinition, type SiteContent, type SiteData } from "../content/site";
import { strings, stringsDefinition, type StringsContent, type StringsData } from "../content/strings";
import { integrations } from "../integrations/config";
import { localizeLinks, type SitePage } from "../content/localizeLinks";
import { codeSitePages } from "../content/pages";
import type { Fields } from "../content/defineWidget";

/** What CommonHandler returns: the header, footer, strings and site settings with every locale's values, and the site's pages. */
export interface CommonData {
  header?: HeaderContent;
  footer?: FooterContent;
  strings?: StringsContent;
  site?: SiteContent;
  pages?: SitePage[];
}

/** The site's pages from CommonHandler, else the pages in code. */
export const sitePagesOf = (common?: CommonData) => common?.pages ?? codeSitePages();

const inLocale = (fields: Fields, content: object, locale: Locale, pages: SitePage[]) =>
  localizeLinks(fields, localize(fields, content, locale), locale, pages);

/** The page in another locale (or this one: current). */
export interface Alternate {
  locale: Locale;
  /** The locale's name in its own language: "English", "العربية". */
  label: string;
  href: string;
  current: boolean;
}

/** A page in each locale it is in; none for a page that isn't one of the site's pages. */
export const alternatesOf = (pageName: string | undefined, locale: Locale, pages: SitePage[]): Alternate[] => {
  const page = pages.find(({ name }) => name === pageName);
  return (page?.locales ?? []).map((other) => ({
    locale: other,
    label: localeLabel(other, page?.locales),
    href: localePath(other, page!.url),
    current: other === locale,
  }));
};

/** The site's address for absolute URLs, such as https://www.example.com, from SITE_URL; none without it. */
export const siteUrl = (): string | undefined => process.env.SITE_URL?.trim().replace(/\/+$/, "") || undefined;

export const siteCommon = (common?: CommonData, locale: Locale = DEFAULT_LOCALE, pageName?: string) => ({
  header: inLocale(headerDefinition.fields, common?.header ?? header, locale, sitePagesOf(common)) as HeaderData,
  footer: inLocale(footerDefinition.fields, common?.footer ?? footer, locale, sitePagesOf(common)) as FooterData,
  strings: localize(stringsDefinition.fields, common?.strings ?? strings, locale) as StringsData,
  site: inLocale(siteDefinition.fields, common?.site ?? site, locale, sitePagesOf(common)) as SiteData,
  integrations: integrations(),
  year: new Date().getFullYear(),
  locale,
  alternates: alternatesOf(pageName, locale, sitePagesOf(common)),
  siteUrl: siteUrl(),
});

export type SiteCommon = ReturnType<typeof siteCommon>;
