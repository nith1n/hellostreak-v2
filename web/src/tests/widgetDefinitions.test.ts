import { describe, test, expect } from "bun:test";
import { readdirSync } from "fs";
import { join } from "path";
import { definePage, localesOf, pageData, use, widgetType } from "../content/definePage";
import { LOCALES } from "../content/locales";
import allWidgets from "../content/widgets";
import type { Widget } from "../content/defineWidget";

const SRC = join(import.meta.dir, "..");
const widgets = Object.values<Widget>(allWidgets);

describe("widget definitions", () => {
  test("every definition file is listed in the index", () => {
    const files = readdirSync(join(SRC, "content/widgets")).filter((file) => file !== "index.ts");
    expect(widgets.map(({ name }) => `${name}.ts`).sort()).toEqual(files.sort());
  });

  // Nav, footer and cookie banner belong to the whole site, not to a page.
  test("every widget has a definition, and every definition a widget", () => {
    const files = readdirSync(join(SRC, "widgets")).map((file) => file.replace(".tsx", ""));
    const defined = widgets.map(({ name }) => widgetType(name));
    expect([...defined, "CookieConsent", "HelloFooter", "HelloNav", "WhatsAppButton"].sort()).toEqual(files.sort());
  });

  test("no list item field is named id: every item already has one", () => {
    const lists = widgets.flatMap(({ fields }) => Object.values(fields)).filter((field) => field.type === "list");
    expect(lists.filter((list) => "id" in list.of)).toEqual([]);
  });
});

describe("use", () => {
  test("the page's values replace the widget's defaults", () => {
    expect(use("HelloBanner", { heading: "H" }).data).toEqual({ heading: "H", accentColor: "#818cf8", animationMs: 700 });
    expect(use("HelloBanner", { heading: "H", accentColor: "#fff" }).data).toEqual({
      heading: "H",
      accentColor: "#fff",
      animationMs: 700,
    });
  });

  test("the same widget twice has its own content", () => {
    expect([use("HelloBanner", { heading: "A" }), use("HelloBanner", { heading: "B" })].map((w) => w.data.heading)).toEqual(["A", "B"]);
  });

  test("values are checked against the widget's fields", () => {
    // @ts-expect-error unknown field
    use("HelloBanner", { headin: "x" });
    // @ts-expect-error wrong type
    use("HelloBanner", { heading: 1 });
  });
});

describe("definePage", () => {
  test("a widget's name as id needs only its values; another id takes a use", () => {
    const page = definePage({
      HelloBanner: { heading: "A" },
      SecondBanner: use("HelloBanner", { heading: "B" }),
    });
    expect(Object.values(page).map(({ widget }) => widget.name)).toEqual(["helloBanner", "helloBanner"]);
    expect(Object.values(page).map(({ data }) => data.heading)).toEqual(["A", "B"]);
  });

  test("ids and values are checked", () => {
    // @ts-expect-error not a widget's name
    definePage({ HelloBaner: { heading: "A" } });
    // @ts-expect-error unknown field
    definePage({ HelloBanner: { headin: "A" } });
    // @ts-expect-error wrong type in a list
    definePage({ HelloFeatures: { features: [{ id: "a", title: 1 }] } });
    // @ts-expect-error not a widget
    expect(() => use("Nope", {})).toThrow();
  });

  test("translated fields take a value per locale; shared fields don't", () => {
    definePage({ HelloBanner: { heading: { "en-ae": "Hi", "ar-ae": "مرحباً" }, accentColor: "#fff" } });
    definePage({ HelloBanner: { heading: "Same everywhere", cta: { label: { "ar-ae": "ابدأ" }, href: "/" } } });
    // @ts-expect-error a shared field (color) has one value
    definePage({ HelloBanner: { heading: "x", accentColor: { "en-ae": "#fff" } } });
    // @ts-expect-error not a locale
    definePage({ HelloBanner: { heading: { "ar-ea": "x" } } });
    // @ts-expect-error a link's href is shared
    definePage({ HelloBanner: { heading: "x", cta: { label: "Go", href: { "en-ae": "/" } } } });
  });

  test("a page is in every locale unless it lists its locales", () => {
    expect(localesOf(definePage({ HelloBanner: { heading: "A" } }))).toEqual(LOCALES);
    expect(localesOf(definePage({ HelloBanner: { heading: "A" } }, { locales: ["ar-ae"] }))).toEqual(["ar-ae"]);
  });
});

describe("repeated widgets", () => {
  const page = definePage({
    HelloBanner: { heading: "First" },
    SecondBanner: use("HelloBanner", { heading: "Second" }),
    HelloFeatures: { heading: "Only one", features: [] },
  });

  test("only the second and later uses of a widget get an idSuffix", () => {
    const data = pageData(page, "en-ae") as Record<string, { idSuffix?: string }>;
    expect(data.HelloBanner?.idSuffix).toBeUndefined();
    expect(data.SecondBanner?.idSuffix).toBe("-SecondBanner");
    expect(data.HelloFeatures?.idSuffix).toBeUndefined();
  });
});
