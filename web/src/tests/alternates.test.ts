// The page in each of its locales: the language switcher (HelloNav) and canonical/hreflang (PageHead).
import { afterEach, describe, expect, test } from "bun:test";
import { localeLabel } from "../content/locales";
import type { SitePage } from "../content/localizeLinks";
import getListPageData from "../handlers/ListPageHandler";
import { alternatesOf, siteCommon, siteUrl } from "../lib/siteCommon";
import HelloNav from "../widgets/HelloNav";
import PageHead from "../widgets/PageHead";

const pages: SitePage[] = [
  { name: "about", url: "/about", locales: ["en-ae", "ar-ae"] },
  { name: "offers", url: "/offers", locales: ["ar-ae"] },
  { name: "pricing", url: "/pricing", locales: ["en-ae"] },
];

const savedSiteUrl = process.env.SITE_URL;
afterEach(() => {
  if (savedSiteUrl === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = savedSiteUrl;
});

/** Every element in a rendered tree, as [type, props]. */
const elements = (node: unknown): [unknown, Record<string, unknown>][] => {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const { type, props } = node as { type: unknown; props: Record<string, unknown> };
  // Render function components (LocaleSwitcher) to see what they make.
  const inner = typeof type === "function" ? (type as (p: unknown) => unknown)(props) : props.children;
  return [[type, props], ...elements(inner)];
};

describe("alternates", () => {
  test("a page in each locale it is in, named in its own language, the current one marked", () => {
    expect(alternatesOf("about", "ar-ae", pages)).toEqual([
      { locale: "en-ae", label: "English", href: "/about", current: false },
      { locale: "ar-ae", label: "العربية", href: "/ar-ae/about", current: true },
    ]);
    expect(alternatesOf("offers", "ar-ae", pages)).toEqual([
      { locale: "ar-ae", label: "العربية", href: "/ar-ae/offers", current: true },
    ]);
    expect(alternatesOf("gone", "en-ae", pages)).toEqual([]);
  });

  test("two locales with the same language are told apart by region", () => {
    expect(localeLabel("en-us", ["en-ae", "en-us", "ar-ae"])).toBe("English (United States)");
    expect(localeLabel("ar-ae", ["en-ae", "en-us", "ar-ae"])).toBe("العربية");
  });

  test("the handler passes them to widgets", async () => {
    const data = await getListPageData({ pageName: "contact", locale: "ar-ae" });
    expect(data.common.alternates.map(({ href }) => href)).toEqual(["/contact", "/ar-ae/contact"]);
  });
});

describe("the language switcher", () => {
  const links = (pageName: string, locale: "en-ae" | "ar-ae") =>
    elements(HelloNav({ common: siteCommon({ pages }, locale, pageName) }))
      .filter(([, props]) => "hrefLang" in props)
      .map(([, props]) => props.href);

  test("links to the page in the other locales, in the nav and the mobile menu", () => {
    expect(links("about", "en-ae")).toEqual(["/ar-ae/about", "/ar-ae/about"]);
    expect(links("about", "ar-ae")).toEqual(["/about", "/about"]);
  });

  test("the current locale isn't a link", () => {
    const current = elements(HelloNav({ common: siteCommon({ pages }, "ar-ae", "about") })).filter(
      ([, props]) => props["aria-current"],
    );
    expect(current.map(([, props]) => props.children)).toEqual(["العربية", "العربية"]);
  });

  test("isn't there for a page in one locale", () => {
    expect(links("pricing", "en-ae")).toEqual([]);
  });
});

describe("canonical and hreflang", () => {
  const headLinks = (pageName: string, locale: "en-ae" | "ar-ae") =>
    elements(PageHead({ data: { title: "T", description: "D" }, common: siteCommon({ pages }, locale, pageName) }))
      .filter(([type, props]) => type === "link" && ["canonical", "alternate"].includes(String(props.rel)))
      .map(([, { rel, hrefLang, href }]) => [rel, hrefLang, href].filter(Boolean).join(" "));

  test("absolute URLs from SITE_URL, x-default being the default locale's page", () => {
    process.env.SITE_URL = "https://www.example.com/";
    expect(siteUrl()).toBe("https://www.example.com");
    expect(headLinks("about", "ar-ae")).toEqual([
      "canonical https://www.example.com/ar-ae/about",
      "alternate en-AE https://www.example.com/about",
      "alternate ar-AE https://www.example.com/ar-ae/about",
      "alternate x-default https://www.example.com/about",
    ]);
  });

  test("a page in one locale has only its canonical; one not in the default locale no x-default", () => {
    process.env.SITE_URL = "https://www.example.com";
    expect(headLinks("pricing", "en-ae")).toEqual(["canonical https://www.example.com/pricing"]);
    expect(headLinks("offers", "ar-ae")).toEqual(["canonical https://www.example.com/ar-ae/offers"]);
  });

  test("none without SITE_URL", () => {
    delete process.env.SITE_URL;
    expect(headLinks("about", "en-ae")).toEqual([]);
  });
});
