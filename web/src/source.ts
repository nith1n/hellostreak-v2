// Where content comes from: the CMS if one is configured and has it published, otherwise code.
import { listPage, withIdSuffixes, type ListPage, type PageContent } from "./content/definePage";
import { footer, footerDefinition, type FooterData } from "./content/footer";
import { header, headerDefinition, type HeaderData } from "./content/header";
import pages from "./content/pages";
import { getSanityDocuments, getSanityListPage, getSanityPageList, isSanityConfigured } from "./sources/sanity";

/**
 * A page's page head and widget list, in order. Once the CMS has the page, its list decides
 * which widgets are on it; a part it doesn't have yet comes from code, with a warning.
 */
export const getListPage = async (id: string, page: PageContent): Promise<ListPage> => {
  const code = listPage(page);
  const cms = isSanityConfigured() ? await getSanityListPage(id) : undefined;
  if (isSanityConfigured() && !cms) console.warn(`[source] "${id}" is not published in the CMS, using the content in code`);
  if (cms && !cms.head) console.warn(`[source] "${id}" has no page head in the CMS, using the one in code`);
  if (cms && !cms.widgets) console.warn(`[source] "${id}" has no widget list in the CMS, using the widgets in code`);
  return { head: cms?.head ?? code.head, widgets: withIdSuffixes(cms?.widgets ?? code.widgets) };
};

/** A page made in the CMS, by its document id; undefined if it isn't published there. */
export const getCmsPage = async (id: string): Promise<ListPage | undefined> => {
  const cms = isSanityConfigured() ? await getSanityListPage(id) : undefined;
  return cms && { head: cms.head ?? {}, widgets: withIdSuffixes(cms.widgets ?? []) };
};

/** Every page published in the CMS, by document id and URL slug; none without a CMS. */
export const getCmsPageList = async (): Promise<{ id: string; slug: string | null }[]> =>
  isSanityConfigured() ? getSanityPageList() : [];

/** Any list page by id: one with content in code (src/content/pages/index.ts), else one made in the CMS. */
export const getPage = (id: string): Promise<ListPage | undefined> => {
  const code = (pages as Record<string, PageContent>)[id];
  return code ? getListPage(id, code) : getCmsPage(id);
};

/** The header and footer every page has. One the CMS doesn't have yet comes from code, with a warning. */
export const getHeaderAndFooter = async (): Promise<{ header: HeaderData; footer: FooterData }> => {
  const code = { header, footer };
  if (!isSanityConfigured()) return code;
  const cms = await getSanityDocuments({ header: headerDefinition.fields, footer: footerDefinition.fields });
  for (const name of Object.keys(code)) {
    if (!cms[name]) console.warn(`[source] "${name}" is not published in the CMS, using the content in code`);
  }
  return { header: cms.header ?? code.header, footer: cms.footer ?? code.footer };
};
