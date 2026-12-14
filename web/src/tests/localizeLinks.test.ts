import { describe, expect, test } from "bun:test";
import { localizeLinks, pageHref, type SitePage } from "../content/localizeLinks";
import HelloNav from "../widgets/HelloNav";
import { siteCommon } from "../lib/siteCommon";

const pages: SitePage[] = [
  { name: "home", url: "/", locales: ["en-ae", "ar-ae"] },
  { name: "about", url: "/about", locales: ["en-ae", "ar-ae"] },
  { name: "first", url: "/blog/first", locales: ["en-ae", "ar-ae"] },
  { name: "pricing", url: "/pricing", locales: ["en-ae"] },
];

describe("pageHref", () => {
  test("a page of the site goes to the page in the locale", () => {
    expect(pageHref("/", "ar-ae", pages)).toBe("/ar-ae");
    expect(pageHref("/about", "ar-ae", pages)).toBe("/ar-ae/about");
    expect(pageHref("/about/", "ar-ae", pages)).toBe("/ar-ae/about");
    expect(pageHref("/blog/first", "ar-ae", pages)).toBe("/ar-ae/blog/first");
    expect(pageHref("/about#team", "ar-ae", pages)).toBe("/ar-ae/about#team");
    expect(pageHref("/about?x=1", "ar-ae", pages)).toBe("/ar-ae/about?x=1");
  });

  test("the default locale's links don't change", () => {
    expect(pageHref("/about", "en-ae", pages)).toBe("/about");
  });

  test("anything that isn't a page of the site in the locale doesn't change", () => {
    for (const href of ["/pricing", "/files/a.pdf", "/images/a.jpg", "#features", "https://example.com/about", "//cdn.example.com/x", "mailto:a@b.c", "/ar-ae/about"]) {
      expect(pageHref(href, "ar-ae", pages)).toBe(href);
    }
  });
});

test("localizeLinks changes link and url fields, in lists too, and nothing else", () => {
  const fields = {
    cta: { type: "link" },
    more: { type: "url" },
    note: { type: "string" },
    photo: { type: "image" },
    items: { type: "list", of: { href: { type: "url" }, label: { type: "string" } } },
  } as const;
  const data = {
    cta: { label: "Go", href: "/about" },
    more: "/about",
    note: "/about",
    photo: { src: "/about" },
    items: [{ id: "a", href: "/about", label: "/about" }],
  };
  expect(localizeLinks(fields, data, "ar-ae", pages)).toEqual({
    cta: { label: "Go", href: "/ar-ae/about" },
    more: "/ar-ae/about",
    note: "/about",
    photo: { src: "/about" },
    items: [{ id: "a", href: "/ar-ae/about", label: "/about" }],
  });
});

test("HelloNav's logo goes to the locale's home page", () => {
  const hrefOfLogo = (locale: "en-ae" | "ar-ae") =>
    JSON.stringify(HelloNav({ common: siteCommon(undefined, locale) })).match(/"href":"([^"]*)","className":"flex items-center gap-3 group"/)?.[1];
  expect(hrefOfLogo("en-ae")).toBe("/");
  expect(hrefOfLogo("ar-ae")).toBe("/ar-ae");
});
