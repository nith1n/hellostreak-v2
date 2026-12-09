// The pages with content in code (src/content/pages/index.ts), as ListPageHandler returns them from code.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { listPage, pageData, type PageContent } from "../content/definePage";
import type { Field } from "../content/defineWidget";
import pages from "../content/pages";
import getListPageData from "../handlers/ListPageHandler";
import { slotsOf } from "../lib/listPageSitemap";
import { PAGE_URLS } from "../content/pages/urls";
import sitemap from "../../streak.sitemap.json";

const ENV = ["CMS", "SANITY_PROJECT_ID", "SANITY_DATASET"] as const;
const saved = ENV.map((name) => process.env[name]);
beforeAll(() => ENV.forEach((name) => delete process.env[name]));
afterAll(() => ENV.forEach((name, i) => saved[i] !== undefined && (process.env[name] = saved[i])));

const entries = Object.entries(pages) as [keyof typeof pages, PageContent][];

describe.each(entries)("%s", (name, content) => {
  const handler = () => getListPageData({ pageName: name, widgets: slotsOf(listPage(content)) });

  test("fills every required field", () => {
    const empty = Object.entries(content).flatMap(([id, { widget, data }]) =>
      Object.entries<Field>(widget.fields)
        .filter(([field, { required }]) => required && !(data as Record<string, unknown>)[field])
        .map(([field]) => `${id}.${field}`),
    );
    expect(empty).toEqual([]);
  });

  test("has a page head with a title and description", () => {
    expect(listPage(content).head).toMatchObject({ title: expect.any(String), description: expect.any(String) });
  });

  test("its sitemap entry places its widgets, in order", () => {
    const entry = sitemap.find(({ url }) => url === PAGE_URLS[name]);
    const placed = entry?.renderConfig.widgets.map(({ id }) => id).filter((id) => !["HelloNav", "HelloFooter"].includes(id));
    expect(placed).toEqual(Object.keys(content));
  });

  test("the handler returns its content, the header and footer, and status 200", async () => {
    const data = await handler();
    expect(data).toMatchObject({ ...pageData(content), status: 200, HelloNav: { streakCount: 128 }, HelloFooter: {} });
    expect(data.common.header.links?.length).toBeGreaterThan(0);
    expect(data.common.year).toBe(new Date().getFullYear());
  });
});

test("every page has its own title", () => {
  const titles = entries.map(([, content]) => (listPage(content).head as { title: string }).title);
  expect(new Set(titles).size).toBe(titles.length);
});
