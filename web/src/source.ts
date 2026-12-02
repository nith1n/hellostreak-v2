// Where a page's content comes from: the CMS if one is configured and has the page, otherwise code.
import { listPage, withIdSuffixes, type ListPage, type PageContent } from "./content/definePage";
import { getSanityListPage, isSanityConfigured } from "./sources/sanity";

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
