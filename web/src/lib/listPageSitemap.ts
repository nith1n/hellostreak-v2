// A list page's place in streak.sitemap.json. Its widgets go into metadata (read by the layout
// to place them) and widgets[] (read by Streak to render them).
// Each page has one entry per locale.
import type { ListPage } from "../content/definePage";
import { DEFAULT_LOCALE, LOCALES, localePath, type Locale } from "../content/locales";

/** A widget's place on a page. */
export interface Slot {
  id: string;
  type: string;
}

/** What Streak passes to a list page's layout and handler. */
export interface ListPageMetadata {
  /** A page in code ("home", "contact"), or the id of a page made in the CMS. */
  pageName: string;
  /** The locale the page is rendered in (src/content/locales.ts). */
  locale: Locale;
  widgets: Slot[];
}

export const slotsOf = (page: ListPage): Slot[] => page.widgets.map(({ id, type }) => ({ id, type }));

/**
 * Page head and nav, the list (the first widget loads with the page, the rest lazily), the footer,
 * then the cookie banner (with the page: it decides whether a map may load) and the WhatsApp button.
 */
export const sitemapWidgets = (slots: Slot[]) => [
  { id: "PageHead", type: "PageHead" },
  { id: "HelloNav", type: "HelloNav" },
  ...slots.map((slot, i) => (i === 0 ? slot : { ...slot, loadingStrategy: "lazy" as const })),
  { id: "HelloFooter", type: "HelloFooter", loadingStrategy: "lazy" as const },
  { id: "CookieConsent", type: "CookieConsent" },
  { id: "WhatsAppButton", type: "WhatsAppButton" },
];

export interface SitemapEntry {
  url: string;
  renderConfig: Record<string, unknown>;
}

/** Entries for pages made in the CMS have renderIds starting with this; the rest are pages in code. */
export const CMS_RENDER_ID = "page-";

export const isCmsEntry = ({ renderConfig }: SitemapEntry) => String(renderConfig.renderId).startsWith(CMS_RENDER_ID);

/**
 * An entry `bun run sitemap` writes for a page in code: a list page that isn't from the CMS. It is
 * replaced each run, so a page no longer in code (or a locale it is no longer in) leaves the
 * sitemap. Entries with another handler are written by hand and kept.
 */
export const isCodePageEntry = (entry: SitemapEntry) =>
  !isCmsEntry(entry) && entry.renderConfig.dataHandler === "ListPageHandler";

/** A renderId in a locale: the default locale's is the id itself, the others end with the locale ("homeRenderId-ar-ae"). */
export const localeRenderId = (renderId: string, locale: Locale) =>
  locale === DEFAULT_LOCALE ? renderId : `${renderId}-${locale}`;

/**
 * A page with content in code in a locale, from its entry already in the sitemap if there is one
 * (keeping its renderId and other metadata): its widgets from the CMS, or from code until the CMS has it.
 * url is the page's URL in the default locale.
 */
export const codePageEntry = (
  page: { name: string; url: string; locale: Locale; slots: Slot[] },
  existing: SitemapEntry | undefined,
  version: unknown,
): SitemapEntry => {
  const config = existing?.renderConfig ?? { renderId: localeRenderId(`${page.name}RenderId`, page.locale), version };
  const metadata: ListPageMetadata = {
    ...(config.metadata as object),
    pageName: page.name,
    locale: page.locale,
    widgets: page.slots,
  };
  return {
    url: localePath(page.locale, page.url),
    renderConfig: {
      ...config,
      metadata,
      dataHandler: "ListPageHandler",
      rootLayout: "ListPageLayout",
      widgets: sitemapWidgets(page.slots),
    },
  };
};

/** A page made in the CMS in a locale: its URL from its slug, its widgets from the CMS. */
export const cmsPageEntry = (
  page: { id: string; slug: string; locale: Locale; slots: Slot[] },
  version: unknown,
): SitemapEntry => {
  const metadata: ListPageMetadata = { pageName: page.id, locale: page.locale, widgets: page.slots };
  return {
    url: localePath(page.locale, `/${page.slug}`),
    renderConfig: {
      renderId: localeRenderId(`${CMS_RENDER_ID}${page.id}`, page.locale),
      metadata,
      dataHandler: "ListPageHandler",
      rootLayout: "ListPageLayout",
      widgets: sitemapWidgets(page.slots),
      version,
    },
  };
};

/**
 * What stops CMS pages from going into the sitemap: a missing or malformed slug, one starting with
 * a locale's prefix ("ar-ae/…"), or a URL already taken. A page has the same slug in every locale,
 * so checking the default locale's URLs is enough.
 */
export const slugProblems = (
  pages: { id: string; slug: string | null }[],
  codeUrls: string[],
  pattern: RegExp,
  locales: readonly string[] = LOCALES,
) => {
  const problems: string[] = [];
  const taken = new Map(codeUrls.map((url) => [url, "a page in code"]));
  for (const { id, slug } of pages) {
    if (!slug) problems.push(`page ${id} has no URL`);
    else if (!pattern.test(slug)) problems.push(`page ${id}: "${slug}" is not a valid URL`);
    else if (locales.includes(slug.split("/")[0])) problems.push(`page ${id}: /${slug} starts with a locale's prefix`);
    else if (taken.has(`/${slug}`)) problems.push(`page ${id}: /${slug} is already ${taken.get(`/${slug}`)}`);
    else taken.set(`/${slug}`, `page ${id}`);
  }
  return problems;
};
