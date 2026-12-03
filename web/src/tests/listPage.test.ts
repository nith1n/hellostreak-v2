import { describe, expect, test } from "bun:test";
import { WidgetPlaceholder } from "streak-forge/components";
import { listPage } from "../content/definePage";
import { home } from "../content/home";
import ListPageLayout from "../layouts/ListPageLayout";
import { sitemapWidgets, slotsOf } from "../lib/listPageSitemap";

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
