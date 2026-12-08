import { describe, expect, test } from "bun:test";
import { WidgetPlaceholder } from "streak-forge/components";
import { listPage } from "../content/definePage";
import { home } from "../content/pages/home";
import ListPageLayout from "../layouts/ListPageLayout";
import { CODE_PAGE_URLS, PAGE_SLUG, PAGE_URLS } from "../content/pages/urls";
import pages from "../content/pages";
import {
  cmsPageEntry,
  codePageEntry,
  isCmsEntry,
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
    const page = listPage(home);
    expect(page.head).toEqual(home.PageHead.data);
    expect(page.widgets.map(({ id }) => id)).toEqual(Object.keys(home).filter((id) => id !== "PageHead"));
  });

  test("sitemap widgets: head and nav, the list (first loads with the page), footer", () => {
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
    ]);
  });

  test("the layout places the widgets it is given, in order", () => {
    const slots = slotsOf(listPage(home));
    expect(placeholders(ListPageLayout({ widgets: slots }))).toEqual([
      "PageHead",
      "HelloNav",
      ...slots.map(({ id }) => id),
      "HelloFooter",
    ]);
    expect(placeholders(ListPageLayout({}))).toEqual(["PageHead", "HelloNav", "HelloFooter"]);
  });
});

describe("pages in code in the sitemap", () => {
  test("every page in code has a URL, and an entry for it", () => {
    expect(Object.keys(PAGE_URLS).sort()).toEqual(Object.keys(pages).sort());
    for (const [name, url] of Object.entries(PAGE_URLS)) {
      const entry = (sitemap as SitemapEntry[]).find((e) => e.url === url);
      expect(entry?.renderConfig).toMatchObject({ metadata: { pageName: name }, dataHandler: "ListPageHandler" });
    }
  });

  test("a new page gets an entry; a page already there keeps its renderId and metadata", () => {
    const slots = [{ id: "HelloBanner", type: "HelloBanner" }];
    const added = codePageEntry({ name: "contact", url: "/contact", slots }, undefined, "1.0.0");
    expect(added.renderConfig).toMatchObject({
      renderId: "contactRenderId",
      metadata: { pageName: "contact", widgets: slots },
      rootLayout: "ListPageLayout",
      version: "1.0.0",
    });
    expect(isCmsEntry(added)).toBe(false);

    const existing = { url: "/", renderConfig: { renderId: "homeRenderId", metadata: { seoTitle: "Home" }, version: "2.0.0" } };
    expect(codePageEntry({ name: "home", url: "/", slots }, existing, "1.0.0").renderConfig).toMatchObject({
      renderId: "homeRenderId",
      metadata: { seoTitle: "Home", pageName: "home", widgets: slots },
      version: "2.0.0",
    });
  });
});

describe("pages made in the CMS in the sitemap", () => {
  test("an entry from the page's id, slug and widgets", () => {
    const entry = cmsPageEntry({ id: "abc", slug: "blog/first", slots: [{ id: "b", type: "HelloBanner" }] }, "1.0.0");
    expect(entry.url).toBe("/blog/first");
    expect(entry.renderConfig).toMatchObject({
      renderId: "page-abc",
      metadata: { pageName: "abc", widgets: [{ id: "b", type: "HelloBanner" }] },
      dataHandler: "ListPageHandler",
      rootLayout: "ListPageLayout",
      version: "1.0.0",
    });
    expect(isCmsEntry(entry)).toBe(true);
  });

  test("the pages in code are the sitemap's entries that aren't from the CMS", () => {
    const code = (sitemap as SitemapEntry[]).filter((entry) => !isCmsEntry(entry)).map(({ url }) => url);
    expect(code.sort()).toEqual([...CODE_PAGE_URLS].sort());
  });

  test("slugs that can't go into the sitemap", () => {
    const problems = slugProblems(
      [
        { id: "ok", slug: "pricing" },
        { id: "nested", slug: "blog/first-post" },
        { id: "none", slug: null },
        { id: "bad", slug: "Pricing Page" },
        { id: "code", slug: "about" },
        { id: "twice", slug: "pricing" },
      ],
      CODE_PAGE_URLS,
      PAGE_SLUG,
    );
    expect(problems).toEqual([
      "page none has no URL",
      'page bad: "Pricing Page" is not a valid URL',
      "page code: /about is already a page in code",
      "page twice: /pricing is already page ok",
    ]);
  });
});
