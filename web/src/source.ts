// Where content comes from: the CMS if one is configured and has it published, otherwise code.
// Pages are read in one locale; the header, footer, strings and site settings with every locale's values
// (siteCommon picks one).
import {
  listPage,
  localesOf,
  localizeWidget,
  withIdSuffixes,
  type ListPage,
  type PageContent,
  type PlacedWidget,
} from "./content/definePage";
import { footer, footerDefinition, type FooterContent } from "./content/footer";
import { header, headerDefinition, type HeaderContent } from "./content/header";
import { site, siteDefinition, type SiteContent } from "./content/site";
import { strings, stringsDefinition, type StringsContent } from "./content/strings";
import type { Locale } from "./content/locales";
import pages, { codeSitePages } from "./content/pages";
import { PAGE_URLS } from "./content/pages/urls";
import type { SitePage } from "./content/localizeLinks";
import { LOCALES } from "./content/locales";
import widgets from "./content/widgets";
import { localize } from "./content/localize";
import { getCms } from "./sources";

const inLocale = (placed: PlacedWidget[], locale: Locale): PlacedWidget[] =>
  placed.map((widget) => ({ ...widget, data: localizeWidget(widget.type, widget.data, locale) }));

/**
 * A page in code in a locale: its page head and widget list, in order; undefined if the page isn't
 * in that locale (its Locales in the CMS, else definePage's). Once the CMS has the page, its list
 * decides which widgets are on it; a part it doesn't have yet comes from code, with a warning.
 */
export const getListPage = async (id: string, page: PageContent, locale: Locale): Promise<ListPage | undefined> => {
  const source = getCms();
  const cms = await source?.getListPage(id);
  if (!(cms?.locales ?? localesOf(page)).includes(locale)) return undefined;
  const code = listPage(page, locale);
  if (source && !cms) console.warn(`[source] "${id}" is not published in the CMS, using the content in code`);
  if (cms && !cms.head) console.warn(`[source] "${id}" has no page head in the CMS, using the one in code`);
  if (cms && !cms.widgets) console.warn(`[source] "${id}" has no widget list in the CMS, using the widgets in code`);
  return {
    head: cms?.head ? localize(widgets.pageHead.fields, cms.head, locale) : code.head,
    widgets: withIdSuffixes(cms?.widgets ? inLocale(cms.widgets, locale) : code.widgets),
  };
};

/**
 * A page made in the CMS in a locale, by its document id; undefined if it isn't published there or
 * isn't in that locale. One without locales yet is in every locale.
 */
export const getCmsPage = async (id: string, locale: Locale): Promise<ListPage | undefined> => {
  const cms = await getCms()?.getListPage(id);
  if (!cms || !(cms.locales ?? LOCALES).includes(locale)) return undefined;
  return {
    head: localize(widgets.pageHead.fields, cms.head ?? {}, locale),
    widgets: withIdSuffixes(inLocale(cms.widgets ?? [], locale)),
  };
};

/** Every page published in the CMS, by document id and URL slug; none without a CMS. */
export const getCmsPageList = async (): Promise<{ id: string; slug: string | null }[]> =>
  ((await getCms()?.getPageList()) ?? []).map(({ id, slug }) => ({ id, slug }));

/** Any list page by id in a locale: one with content in code (src/content/pages/index.ts), else one made in the CMS. */
export const getPage = (id: string, locale: Locale): Promise<ListPage | undefined> => {
  const code = (pages as Record<string, PageContent>)[id];
  return code ? getListPage(id, code, locale) : getCmsPage(id, locale);
};

/**
 * UI strings from the CMS, with the text from code for each string, in each locale, the CMS has
 * none for: a string added in code (a new widget's label) shows before editors fill it in.
 */
export const withCodeStrings = (cms: StringsContent): StringsContent => {
  const fields = stringsDefinition.fields;
  const byLocale = LOCALES.map((locale) => [locale, localize(fields, cms, locale), localize(fields, strings, locale)] as const);
  return Object.fromEntries(
    Object.keys(fields).flatMap((name) => {
      const values = byLocale.flatMap(([locale, fromCms, fromCode]) => {
        const value = fromCms[name] ?? fromCode[name];
        return value === undefined ? [] : [[locale, value] as const];
      });
      return values.length ? [[name, Object.fromEntries(values)]] : [];
    }),
  );
};

/** The parts every page has, with every locale's values. */
export interface SiteParts {
  header: HeaderContent;
  footer: FooterContent;
  strings: StringsContent;
  site: SiteContent;
}

/**
 * The parts every page has, with every locale's values: the header, the footer, the UI strings and
 * the site settings. One the CMS doesn't have yet comes from code, with a warning; a UI string the
 * CMS has no text for comes from code too (withCodeStrings).
 */
export const getSiteParts = async (): Promise<SiteParts> => {
  const code: SiteParts = { header, footer, strings, site };
  const source = getCms();
  if (!source) return code;
  const cms = await source.getDocuments({
    header: headerDefinition.fields,
    footer: footerDefinition.fields,
    strings: stringsDefinition.fields,
    site: siteDefinition.fields,
  });
  for (const name of Object.keys(code)) {
    if (!cms[name]) console.warn(`[source] "${name}" is not published in the CMS, using the content in code`);
  }
  return {
    header: cms.header ?? code.header,
    footer: cms.footer ?? code.footer,
    strings: cms.strings ? withCodeStrings(cms.strings) : code.strings,
    site: cms.site ?? code.site,
  };
};

/**
 * The site settings with every locale's values: the CMS's once published, else code (CommonHandler
 * warns about that). For the layout, which doesn't get CommonHandler's data.
 */
export const getSite = async (): Promise<SiteContent> => {
  const source = getCms();
  if (!source) return site;
  const cms = await source.getDocuments({ site: siteDefinition.fields });
  return cms.site ?? site;
};

/**
 * Every page of the site, to point links at a locale's pages: the pages in code and the pages
 * published in the CMS, each in its locales from the CMS if it has them there.
 */
export const getSitePages = async (): Promise<SitePage[]> => {
  const cms = getCms();
  if (!cms) return codeSitePages();
  const [locales, cmsPages] = await Promise.all([cms.getPageLocales(), cms.getPageList()]);
  return [
    ...Object.entries(pages).map(([name, page]) => ({
      name,
      url: PAGE_URLS[name as keyof typeof pages],
      locales: locales[name] ?? localesOf(page),
    })),
    ...cmsPages.flatMap(({ id, slug, locales: own }) =>
      slug ? [{ name: id, url: `/${slug}`, locales: own ?? LOCALES }] : [],
    ),
  ];
};
