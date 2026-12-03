// Data for "/": the home page's head and widget list from src/source.ts, plus header and footer.
import { home } from "../content/home";
import { slotsOf, type ListPageMetadata } from "../lib/listPageSitemap";
import { siteCommon, type CommonData } from "../lib/siteCommon";
import { getListPage } from "../source";

const getHomePage = async (metadata?: Partial<ListPageMetadata>, { common }: { common?: CommonData } = {}) => {
  const page = await getListPage("home", home);

  // The layout only has places for the widgets the sitemap was made with.
  if (JSON.stringify(slotsOf(page)) !== JSON.stringify(metadata?.widgets ?? [])) {
    console.warn('[HomePageHandler] the home page\'s widgets have changed: run "bun run sitemap" to show them');
  }

  return {
    ...Object.fromEntries(page.widgets.map(({ id, data }) => [id, data])),
    common: siteCommon(common),
    PageHead: page.head,
    HelloNav: { streakCount: 128 },
    HelloFooter: {},
    status: 200,
  };
};

export default getHomePage;
