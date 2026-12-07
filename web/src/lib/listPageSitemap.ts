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
  /** A page in code ("home", "contact"), or the id of a page made in the CMS. */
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

export interface SitemapEntry {
  url: string;
  renderConfig: Record<string, unknown>;
}

/** Entries for pages made in the CMS have renderIds starting with this; the rest are pages in code. */
export const CMS_RENDER_ID = "page-";

export const isCmsEntry = ({ renderConfig }: SitemapEntry) => String(renderConfig.renderId).startsWith(CMS_RENDER_ID);

/**
 * A page with content in code, from its entry already in the sitemap if there is one (keeping its
 * renderId and other metadata): its widgets from the CMS, or from code until the CMS has it.
 */
export const codePageEntry = (
  page: { name: string; url: string; slots: Slot[] },
  existing: SitemapEntry | undefined,
  version: unknown,
): SitemapEntry => {
  const config = existing?.renderConfig ?? { renderId: `${page.name}RenderId`, version };
  const metadata: ListPageMetadata = { ...(config.metadata as object), pageName: page.name, widgets: page.slots };
  return {
    url: page.url,
    renderConfig: {
      ...config,
      metadata,
      dataHandler: "ListPageHandler",
      rootLayout: "ListPageLayout",
      widgets: sitemapWidgets(page.slots),
    },
  };
};

/** A page made in the CMS: its URL from its slug, its widgets from the CMS. */
export const cmsPageEntry = (page: { id: string; slug: string; slots: Slot[] }, version: unknown): SitemapEntry => {
  const metadata: ListPageMetadata = { pageName: page.id, widgets: page.slots };
  return {
    url: `/${page.slug}`,
    renderConfig: {
      renderId: `${CMS_RENDER_ID}${page.id}`,
      metadata,
      dataHandler: "ListPageHandler",
      rootLayout: "ListPageLayout",
      widgets: sitemapWidgets(page.slots),
      version,
    },
  };
};

/** What stops CMS pages from going into the sitemap: a missing or malformed slug, or a URL already taken. */
export const slugProblems = (pages: { id: string; slug: string | null }[], codeUrls: string[], pattern: RegExp) => {
  const problems: string[] = [];
  const taken = new Map(codeUrls.map((url) => [url, "a page in code"]));
  for (const { id, slug } of pages) {
    if (!slug) problems.push(`page ${id} has no URL`);
    else if (!pattern.test(slug)) problems.push(`page ${id}: "${slug}" is not a valid URL`);
    else if (taken.has(`/${slug}`)) problems.push(`page ${id}: /${slug} is already ${taken.get(`/${slug}`)}`);
    else taken.set(`/${slug}`, `page ${id}`);
  }
  return problems;
};
