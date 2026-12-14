import { describe, test, expect } from "bun:test";
import { readdirSync } from "fs";
import { join } from "path";
import { definePage, localesOf, pageData, use } from "../content/definePage";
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

  // Nav and footer belong to the whole site, not to a page.
  test("every widget has a definition, and every definition a widget", () => {
    const files = readdirSync(join(SRC, "widgets")).map((file) => file.replace(".tsx", ""));
    const defined = widgets.map(({ name }) => name.charAt(0).toUpperCase() + name.slice(1));
    expect([...defined, "HelloFooter", "HelloNav"].sort()).toEqual(files.sort());
  });

  test("no list item field is named id: every item already has one", () => {
    const lists = widgets.flatMap(({ fields }) => Object.values(fields)).filter((field) => field.type === "list");
    expect(lists.filter((list) => "id" in list.of)).toEqual([]);
  });
});

describe("use", () => {
  test("the page's values replace the widget's defaults", () => {
    expect(use("HelloMessage", { quote: "Q" }).data).toEqual({
      quote: "Q",
      author: { "en-ae": "Streak.js Team", "ar-ae": "فريق Streak.js" },
    });
    expect(use("HelloMessage", { quote: "Q", author: "Me" }).data).toEqual({ quote: "Q", author: "Me" });
  });

  test("the same widget twice has its own content", () => {
    expect([use("HelloMessage", { quote: "A" }), use("HelloMessage", { quote: "B" })].map((w) => w.data.quote)).toEqual(["A", "B"]);
  });

  test("values are checked against the widget's fields", () => {
    // @ts-expect-error unknown field
    use("HelloMessage", { quot: "x" });
    // @ts-expect-error wrong type
    use("HelloMessage", { quote: 1 });
  });
});

describe("definePage", () => {
  test("a widget's name as id needs only its values; another id takes a use", () => {
    const page = definePage({
      HelloMessage: { quote: "A" },
      SecondMessage: use("HelloMessage", { quote: "B" }),
    });
    expect(Object.values(page).map(({ widget }) => widget.name)).toEqual(["helloMessage", "helloMessage"]);
    expect(Object.values(page).map(({ data }) => data.quote)).toEqual(["A", "B"]);
  });

  test("ids and values are checked", () => {
    // @ts-expect-error not a widget's name
    definePage({ HelloMesage: { quote: "A" } });
    // @ts-expect-error unknown field
    definePage({ HelloMessage: { quot: "A" } });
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
    expect(localesOf(definePage({ HelloMessage: { quote: "A" } }))).toEqual(LOCALES);
    expect(localesOf(definePage({ HelloMessage: { quote: "A" } }, { locales: ["ar-ae"] }))).toEqual(["ar-ae"]);
  });
});

describe("repeated widgets", () => {
  const page = definePage({
    HelloBanner: { heading: "First" },
    SecondBanner: use("HelloBanner", { heading: "Second" }),
    HelloMessage: { quote: "Only one" },
  });

  test("only the second and later uses of a widget get an idSuffix", () => {
    const data = pageData(page, "en-ae") as Record<string, { idSuffix?: string }>;
    expect(data.HelloBanner?.idSuffix).toBeUndefined();
    expect(data.SecondBanner?.idSuffix).toBe("-SecondBanner");
    expect(data.HelloMessage?.idSuffix).toBeUndefined();
  });
});
