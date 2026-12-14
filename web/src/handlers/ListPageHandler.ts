// Data for every page: the pages in code and the pages made in the CMS. The sitemap's metadata names
// the page (pageName: "home", "contact"…, or the CMS document's id), its locale, and the widgets the
// layout has places for.
import { DEFAULT_LOCALE } from "../content/locales";
import { slotsOf, type ListPageMetadata } from "../lib/listPageSitemap";
import { siteCommon, type CommonData } from "../lib/siteCommon";
import { getPage } from "../source";

const getListPageData = async (metadata?: Partial<ListPageMetadata>, { common }: { common?: CommonData } = {}) => {
  const name = metadata?.pageName ?? "home";
  const locale = metadata?.locale ?? DEFAULT_LOCALE;
  const found = await getPage(name, locale);
  if (!found) {
    console.warn(`[ListPageHandler] "${name}" is not published in ${locale}: run "bun run sitemap" to leave it out`);
  }
  const page = found ?? { head: {}, widgets: [] };

  // The layout only has places for the widgets the sitemap was made with.
  if (found && JSON.stringify(slotsOf(page)) !== JSON.stringify(metadata?.widgets ?? [])) {
    console.warn(`[ListPageHandler] "${name}"'s widgets have changed: run "bun run sitemap" to show them`);
  }

  return {
    ...Object.fromEntries(page.widgets.map(({ id, data }) => [id, data])),
    common: siteCommon(common, locale),
    PageHead: page.head,
    HelloNav: { streakCount: 128 },
    HelloFooter: {},
    status: 200,
  };
};

export default getListPageData;
