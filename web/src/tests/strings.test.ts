// UI strings (src/content/strings.ts) and locale formatting (src/lib/format.ts): every string in
// every locale, what widgets show from them, and numbers and dates in each locale.
import { describe, expect, test } from "bun:test";
import { isPerLocale, localize } from "../content/localize";
import { LOCALE_LABELS, LOCALES, localeLabel } from "../content/locales";
import { fill, strings, stringsDefinition } from "../content/strings";
import getCommonData from "../handlers/CommonHandler";
import { formatDate, formatNumber, formatPrice } from "../lib/format";
import { siteCommon } from "../lib/siteCommon";
import HelloBanner from "../widgets/HelloBanner";
import HelloFeatures from "../widgets/HelloFeatures";
import HelloFooter from "../widgets/HelloFooter";
import HelloNav from "../widgets/HelloNav";

/** Every element in a rendered tree, as props; function components are rendered too. */
const elements = (node: unknown): Record<string, unknown>[] => {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const { type, props } = node as { type: unknown; props: Record<string, unknown> };
  const inner = typeof type === "function" ? (type as (p: unknown) => unknown)(props) : props.children;
  return [props, ...elements(inner)];
};

/** The text in a rendered tree. */
const texts = (node: unknown): string[] =>
  elements(node).flatMap(({ children }) =>
    [children].flat().filter((child): child is string => typeof child === "string"),
  );

describe("the strings in code", () => {
  test("have every field, in every locale", () => {
    for (const name of Object.keys(stringsDefinition.fields)) {
      const value = (strings as Record<string, unknown>)[name];
      expect(isPerLocale(value)).toBe(true);
      for (const locale of LOCALES) {
        expect((value as Record<string, string>)[locale], `${name} in ${locale}`).toBeTruthy();
      }
    }
  });

  test("keep the same placeholders in every locale", () => {
    for (const [name, value] of Object.entries(strings)) {
      const placeholders = LOCALES.map((locale) =>
        ((value as Record<string, string>)[locale]?.match(/\{\w+\}/g) ?? []).sort().join(),
      );
      expect(new Set(placeholders).size, name).toBe(1);
    }
  });

  test("CommonHandler passes them, and widgets get one locale's", async () => {
    const common = await getCommonData();
    expect(common.strings).toEqual(strings);
    expect(siteCommon(common, "ar-ae").strings).toEqual(localize(stringsDefinition.fields, strings, "ar-ae"));
    expect(siteCommon(common, "ar-ae").strings.menuToggle).toBe("إظهار القائمة أو إخفاؤها");
  });
});

describe("fill", () => {
  test("puts values in their placeholders, and leaves unknown ones", () => {
    expect(fill("{count} day streak", { count: 7 })).toBe("7 day streak");
    expect(fill("{a} and {b}", { a: "x" })).toBe("x and {b}");
    expect(fill("no placeholders", { a: "x" })).toBe("no placeholders");
  });
});

describe("widgets show the page's locale's strings", () => {
  test("the nav's menu button and language switcher", () => {
    const pages = [{ name: "about", url: "/about", locales: [...LOCALES] }];
    const props = elements(HelloNav({ common: siteCommon({ pages }, "ar-ae", "about") }));
    expect(props.find(({ id }) => id === "mobile-menu-btn")?.["aria-label"]).toBe("إظهار القائمة أو إخفاؤها");
    expect(props.find(({ role }) => role === "group")?.["aria-label"]).toBe("اللغة");
  });

  test("the banner's scroll hint, and nothing without strings", () => {
    const data = { heading: "T" };
    expect(texts(HelloBanner({ data, common: siteCommon({}, "ar-ae") }))).toContain("مرّر للأسفل");
    expect(texts(HelloBanner({ data, common: siteCommon({}, "en-ae") }))).toContain("scroll");
    expect(texts(HelloBanner({ data }))).not.toContain("scroll");
  });

  test("the footer's year and built-with text", () => {
    const common = siteCommon({}, "ar-ae");
    const text = texts(HelloFooter({ common: { ...common, year: 2026 } }));
    expect(text).toContain("بُني باستخدام ");
    expect(text.join("")).toContain("2026");
  });
});

describe("formatting", () => {
  test("numbers in each locale", () => {
    expect(formatNumber("en-ae", 1234.5)).toBe("1,234.5");
    expect(formatNumber("ar-ae", 1234.5)).toBe(new Intl.NumberFormat("ar-AE").format(1234.5));
    expect(formatNumber("en-ae", 2026, { useGrouping: false })).toBe("2026");
  });

  test("dates, the same day in every time zone", () => {
    expect(formatDate("en-ae", "2026-12-08")).toBe("8 December 2026");
    expect(formatDate("ar-ae", "2026-12-08")).toContain("ديسمبر");
    expect(formatDate("en-ae", "2026-12-08", { month: "short", day: "numeric" })).toBe("8 Dec");
  });

  test("prices with their currency", () => {
    expect(formatPrice("en-ae", 99, "AED").replace(/\s/g, " ")).toBe("AED 99.00");
    expect(formatPrice("ar-ae", 99, "AED")).toContain("د.إ.");
  });
});

describe("switcher labels", () => {
  test("LOCALE_LABELS replaces a locale's own name", () => {
    expect(localeLabel("en-ae")).toBe("English");
    (LOCALE_LABELS as Record<string, string>)["en-ae"] = "EN";
    try {
      expect(localeLabel("en-ae")).toBe("EN");
    } finally {
      delete (LOCALE_LABELS as Record<string, string>)["en-ae"];
    }
  });
});

describe("text that is content comes from content, and shows nothing when empty", () => {
  test("the banner's badge", () => {
    expect(texts(HelloBanner({ data: { heading: "T", badge: "New" } }))).toContain("New");
    expect(texts(HelloBanner({ data: { heading: "T" } })).join(" ")).not.toContain("Streak.js");
  });

  test("the features' button and panel only with a label and something in the panel", () => {
    const data = { heading: "H", features: [] };
    const button = (props: object) => elements(HelloFeatures({ data: { ...data, ...props } })).find(({ id }) => id === "expand-features-btn");
    expect(button({ moreLabel: "More", moreSteps: ["One"] })).toBeDefined();
    expect(texts(HelloFeatures({ data: { ...data, moreLabel: "More", moreHeading: "How", moreSteps: ["One"] } }))).toEqual(
      expect.arrayContaining(["More", "How", "One"]),
    );
    expect(button({ moreSteps: ["One"] })).toBeUndefined();
    expect(button({ moreLabel: "More" })).toBeUndefined();
  });

  test("the site's name in the nav and footer", () => {
    const common = siteCommon({ header: { name: "Acme" }, footer: { name: "Acme" } });
    expect(texts(HelloNav({ common }))).toContain("Acme");
    expect(texts(HelloFooter({ common }))).toContain("Acme");
    expect(texts(HelloNav({ common: siteCommon({ header: {} }) })).join(" ")).not.toContain("Streak");
  });
});
