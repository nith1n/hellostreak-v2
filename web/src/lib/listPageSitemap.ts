// A list page's place in streak.sitemap.json. Its widgets go into metadata (read by the layout
// to place them) and widgets[] (read by Streak to render them).
import type { ListPage } from "../content/definePage";

/** A widget's place on a page. */
export interface Slot {
  id: string;
  type: string;
}

/** What Streak passes to a list page's layout and handler. */
export interface ListPageMetadata {
  /** "home", or the id of a page made in the CMS. */
  pageName: string;
  widgets: Slot[];
}

export const slotsOf = (page: ListPage): Slot[] => page.widgets.map(({ id, type }) => ({ id, type }));

/** Page head and nav, the list (the first widget loads with the page, the rest lazily), then the footer. */
export const sitemapWidgets = (slots: Slot[]) => [
  { id: "PageHead", type: "PageHead" },
  { id: "HelloNav", type: "HelloNav" },
  ...slots.map((slot, i) => (i === 0 ? slot : { ...slot, loadingStrategy: "lazy" as const })),
  { id: "HelloFooter", type: "HelloFooter", loadingStrategy: "lazy" as const },
];
