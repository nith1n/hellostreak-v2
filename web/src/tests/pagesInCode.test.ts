// The pages with content in code (src/content/pages/index.ts), as ListPageHandler returns them from
// code, in each locale they are in.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { listPage, localesOf, pageData, type PageContent } from "../content/definePage";
import type { Fields } from "../content/defineWidget";
import { LOCALES, localePath } from "../content/locales";
import { localizeLinks } from "../content/localizeLinks";
import pages, { codeSitePages } from "../content/pages";
import getListPageData from "../handlers/ListPageHandler";
import { slotsOf } from "../lib/listPageSitemap";
import { PAGE_URLS } from "../content/pages/urls";
import sitemap from "../../streak.sitemap.json";

const ENV = ["CMS", "SANITY_PROJECT_ID", "SANITY_DATASET"] as const;
const saved = ENV.map((name) => process.env[name]);
beforeAll(() => ENV.forEach((name) => delete process.env[name]));
afterAll(() => ENV.forEach((name, i) => saved[i] !== undefined && (process.env[name] = saved[i])));

const entries = Object.entries(pages) as [keyof typeof pages, PageContent][];
const inLocales = entries.flatMap(([name, content]) => localesOf(content).map((locale) => [name, locale, content] as const));

/** Required fields with no value, in lists too: "HelloFeatures.features.f1.title". */
const missing = (fields: Fields, data: Record<string, unknown>, path: string): string[] =>
  Object.entries(fields).flatMap(([name, field]) => {
    const value = data[name];
    const empty = value === undefined || value === "" || (Array.isArray(value) && !value.length);
    if (empty) return field.required ? [`${path}.${name}`] : [];
    if (field.type !== "list") return [];
    return (value as Record<string, unknown>[]).flatMap((item) => missing(field.of, item, `${path}.${name}.${String(item.id)}`));
  });

describe.each(inLocales)("%s in %s", (name, locale, content) => {
  const handler = () => getListPageData({ pageName: name, locale, widgets: slotsOf(listPage(content, locale)) });

  test("fills every required field", () => {
    const page = listPage(content, locale);
    const empty = [{ id: "PageHead", type: "PageHead", data: page.head }, ...page.widgets].flatMap(({ id, data }) =>
      missing(content[id]!.widget.fields, data as Record<string, unknown>, id),
    );
    expect(empty).toEqual([]);
  });

  test("has a page head with a title and description", () => {
    expect(listPage(content, locale).head).toMatchObject({ title: expect.any(String), description: expect.any(String) });
  });

  test("its sitemap entry places its widgets, in order", () => {
    const entry = sitemap.find(({ url }) => url === localePath(locale, PAGE_URLS[name]));
    const placed = entry?.renderConfig.widgets.map(({ id }) => id).filter((id) => !["HelloNav", "HelloFooter", "CookieConsent", "WhatsAppButton"].includes(id));
    expect(placed).toEqual(Object.keys(content));
  });

  test("the handler returns its content in the locale, the header and footer, and status 200", async () => {
    const data = await handler();
    // Links to the site's pages point at the page's locale.
    const expected = Object.fromEntries(
      Object.entries(pageData(content, locale)).map(([id, values]) => [
        id,
        localizeLinks(content[id]!.widget.fields, values as object, locale, codeSitePages()),
      ]),
    );
    expect(data).toMatchObject({ ...expected, status: 200, HelloNav: {}, HelloFooter: {} });
    expect(data.common.header.links?.length).toBeGreaterThan(0);
    expect(data.common.locale).toBe(locale);
  });
});

test("every page has its own title in each locale", () => {
  for (const locale of LOCALES) {
    const titles = entries.map(([, content]) => (listPage(content, locale).head as { title: string }).title);
    expect(new Set(titles).size).toBe(titles.length);
  }
});

test("Arabic pages have Arabic text, and their own banner image on Home", async () => {
  const en = (await getListPageData({ pageName: "home", locale: "en-ae" })) as Record<string, any>;
  const ar = (await getListPageData({ pageName: "home", locale: "ar-ae" })) as Record<string, any>;
  expect(en.HelloBanner.heading).toBe("Hello, World.");
  expect(ar.HelloBanner.heading).toBe("مرحباً بالعالم.");
  expect(ar.HelloBanner.backgroundImage.src).not.toBe(en.HelloBanner.backgroundImage.src);
  expect(ar.common.header.links[0].label).toBe("الرئيسية");
});

test("links to the site's pages stay in the page's locale", async () => {
  const hrefs = (data: Record<string, any>) => data.common.header.links.map(({ href }: { href: string }) => href);
  const en = (await getListPageData({ pageName: "home", locale: "en-ae" })) as Record<string, any>;
  const ar = (await getListPageData({ pageName: "home", locale: "ar-ae" })) as Record<string, any>;
  expect(hrefs(en)).toEqual(["/", "/contact", "#"]);
  expect(hrefs(ar)).toEqual(["/ar-ae", "/ar-ae/contact", "#"]);
  expect(ar.HelloBanner.cta.href).toBe("#features");
});
