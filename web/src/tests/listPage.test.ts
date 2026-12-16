import { describe, expect, test } from "bun:test";
import { WidgetPlaceholder } from "streak-forge/components";
import { listPage } from "../content/definePage";
import { localize } from "../content/localize";
import widgets from "../content/widgets";
import { home } from "../content/pages/home";
import ListPageLayout from "../layouts/ListPageLayout";
import { LOCALES, localePath } from "../content/locales";
import { CODE_PAGE_URLS, PAGE_SLUG, PAGE_URLS } from "../content/pages/urls";
import pages from "../content/pages";
import {
  cmsPageEntry,
  codePageEntry,
  isCmsEntry,
  isCodePageEntry,
  sitemapWidgets,
  slotsOf,
  slugProblems,
  type SitemapEntry,
} from "../lib/listPageSitemap";
import sitemap from "../../streak.sitemap.json";

const placeholders = (node: unknown): string[] => {
  if (Array.isArray(node)) return node.flatMap(placeholders);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const { type, props } = node as { type: unknown; props: { id?: string; children?: unknown } };
  if (type === WidgetPlaceholder) return [String(props.id)];
  return placeholders(props.children);
};

describe("list pages", () => {
  test("in code: page head apart, the other widgets in written order", () => {
    const page = listPage(home, "en-ae");
    expect(page.head).toEqual(localize(widgets.pageHead.fields, home.PageHead.data, "en-ae"));
    expect(page.widgets.map(({ id }) => id)).toEqual(Object.keys(home).filter((id) => id !== "PageHead"));
  });

  test("sitemap widgets: head and nav, the list (first loads with the page), footer, cookie banner", () => {
    const widgets = sitemapWidgets([
      { id: "a", type: "HelloBanner" },
      { id: "b", type: "HelloBanner" },
    ]);
    expect(widgets.map((w) => `${w.id}${"loadingStrategy" in w ? " lazy" : ""}`)).toEqual([
      "PageHead",
      "HelloNav",
      "a",
      "b lazy",
      "HelloFooter lazy",
      "CookieConsent",
      "WhatsAppButton",
    ]);
  });

  test("the layout places the widgets it is given, in order", async () => {
    const slots = slotsOf(listPage(home, "en-ae"));
    expect(placeholders(await ListPageLayout({ widgets: slots }))).toEqual([
      "PageHead",
      "HelloNav",
      ...slots.map(({ id }) => id),
      "HelloFooter",
      "CookieConsent",
      "WhatsAppButton",
    ]);
    expect(placeholders(await ListPageLayout({}))).toEqual(["PageHead", "HelloNav", "HelloFooter", "CookieConsent", "WhatsAppButton"]);
  });

  test("the layout puts the page's widgets, and only those, in one main landmark", async () => {
    const slots = slotsOf(listPage(home, "en-ae"));
    const mains: unknown[] = [];
    const findMains = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(findMains);
      if (!node || typeof node !== "object" || !("props" in node)) return;
      const { type, props } = node as { type: unknown; props: { children?: unknown } };
      if (type === "main") mains.push(node);
      findMains(props.children);
    };
    findMains(await ListPageLayout({ widgets: slots }));
    expect(mains).toHaveLength(1);
    expect(placeholders(mains[0])).toEqual(slots.map(({ id }) => id));
  });

  test("the layout sets the page's language and direction from its locale", async () => {
    expect((await ListPageLayout({ locale: "ar-ae" })).props).toMatchObject({ lang: "ar-AE", dir: "rtl" });
    expect((await ListPageLayout({ locale: "en-ae" })).props).toMatchObject({ lang: "en-AE", dir: "ltr" });
    expect((await ListPageLayout({})).props).toMatchObject({ lang: "en-AE", dir: "ltr" });
  });
});

describe("pages in code in the sitemap", () => {
  test("every page in code has a URL, and an entry for it in each locale", () => {
    expect(Object.keys(PAGE_URLS).sort()).toEqual(Object.keys(pages).sort());
    for (const [name, url] of Object.entries(PAGE_URLS)) {
      for (const locale of LOCALES) {
        const entry = (sitemap as SitemapEntry[]).find((e) => e.url === localePath(locale, url));
        expect(entry?.renderConfig).toMatchObject({ metadata: { pageName: name, locale }, dataHandler: "ListPageHandler" });
      }
    }
  });

  test("a new page gets an entry; a page already there keeps its renderId and metadata", () => {
    const slots = [{ id: "HelloBanner", type: "HelloBanner" }];
    const added = codePageEntry({ name: "careers", url: "/careers", locale: "en-ae", slots }, undefined, "1.0.0");
    expect(added.url).toBe("/careers");
    expect(added.renderConfig).toMatchObject({
      renderId: "careersRenderId",
      metadata: { pageName: "careers", locale: "en-ae", widgets: slots },
      rootLayout: "ListPageLayout",
      version: "1.0.0",
    });
    expect(isCmsEntry(added)).toBe(false);

    const existing = { url: "/", renderConfig: { renderId: "homeRenderId", metadata: { seoTitle: "Home" }, version: "2.0.0" } };
    expect(codePageEntry({ name: "home", url: "/", locale: "en-ae", slots }, existing, "1.0.0").renderConfig).toMatchObject({
      renderId: "homeRenderId",
      metadata: { seoTitle: "Home", pageName: "home", widgets: slots },
      version: "2.0.0",
    });
  });

  test("another locale's entry has its prefix in the URL and the locale at the end of the renderId", () => {
    const slots = [{ id: "HelloBanner", type: "HelloBanner" }];
    const home = codePageEntry({ name: "home", url: "/", locale: "ar-ae", slots }, undefined, "1.0.0");
    const about = codePageEntry({ name: "about", url: "/about", locale: "ar-ae", slots }, undefined, "1.0.0");
    expect(home.url).toBe("/ar-ae");
    expect(about.url).toBe("/ar-ae/about");
    expect(about.renderConfig).toMatchObject({ renderId: "aboutRenderId-ar-ae", metadata: { locale: "ar-ae" } });
  });
});

describe("pages made in the CMS in the sitemap", () => {
  test("an entry from the page's id, slug and widgets", () => {
    const slots = [{ id: "b", type: "HelloBanner" }];
    const entry = cmsPageEntry({ id: "abc", slug: "blog/first", locale: "en-ae", slots }, "1.0.0");
    expect(entry.url).toBe("/blog/first");
    expect(entry.renderConfig).toMatchObject({
      renderId: "page-abc",
      metadata: { pageName: "abc", locale: "en-ae", widgets: [{ id: "b", type: "HelloBanner" }] },
      dataHandler: "ListPageHandler",
      rootLayout: "ListPageLayout",
      version: "1.0.0",
    });
    expect(isCmsEntry(entry)).toBe(true);

    const arabic = cmsPageEntry({ id: "abc", slug: "blog/first", locale: "ar-ae", slots }, "1.0.0");
    expect(arabic.url).toBe("/ar-ae/blog/first");
    expect(arabic.renderConfig).toMatchObject({ renderId: "page-abc-ar-ae", metadata: { locale: "ar-ae" } });
    expect(isCmsEntry(arabic)).toBe(true);
  });

  test("the pages in code are the sitemap's entries that aren't from the CMS", () => {
    const code = (sitemap as SitemapEntry[]).filter((entry) => !isCmsEntry(entry)).map(({ url }) => url);
    expect(code.sort()).toEqual(LOCALES.flatMap((locale) => CODE_PAGE_URLS.map((url) => localePath(locale, url))).sort());
  });

  test("slugs that can't go into the sitemap", () => {
    const problems = slugProblems(
      [
        { id: "ok", slug: "pricing" },
        { id: "nested", slug: "blog/first-post" },
        { id: "none", slug: null },
        { id: "bad", slug: "Pricing Page" },
        { id: "code", slug: "contact" },
        { id: "twice", slug: "pricing" },
        { id: "prefix", slug: "ar-ae/offers" },
        { id: "locale", slug: "ar-ae" },
      ],
      CODE_PAGE_URLS,
      PAGE_SLUG,
    );
    expect(problems).toEqual([
      "page none has no URL",
      'page bad: "Pricing Page" is not a valid URL',
      "page code: /contact is already a page in code",
      "page twice: /pricing is already page ok",
      "page prefix: /ar-ae/offers starts with a locale's prefix",
      "page locale: /ar-ae starts with a locale's prefix",
    ]);
  });
});

describe("which entries bun run sitemap writes", () => {
  const entry = (renderId: string, dataHandler: string) => ({ url: "/x", renderConfig: { renderId, dataHandler } });

  test("a list page not from the CMS is a page in code's, replaced each run; others are kept", () => {
    expect(isCodePageEntry(entry("oldPageRenderId", "ListPageHandler"))).toBe(true);
    expect(isCodePageEntry(entry("page-abc", "ListPageHandler"))).toBe(false);
    expect(isCodePageEntry(entry("handWritten", "OtherHandler"))).toBe(false);
  });
});
