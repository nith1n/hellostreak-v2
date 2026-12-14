/**
 * Tests for the handler `common` key contract.
 *
 * ListPageHandler returns a `common` key — Streak passes this as props.common
 * to every widget on the page, giving all widgets access to shared data
 * (header, footer, year) without repeating it in each widget's own key.
 *
 * Run with:  bun test
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { DEFAULT_LOCALE } from "../content/locales";
import getListPageData from "../handlers/ListPageHandler";
import pages from "../content/pages";
import HelloFooter from "../widgets/HelloFooter";
import HelloNav from "../widgets/HelloNav";

let data: Awaited<ReturnType<typeof getListPageData>>;

// Content from code: these tests don't read the CMS.
const ENV = ["CMS", "SANITY_PROJECT_ID", "SANITY_DATASET"] as const;
const saved = ENV.map((name) => process.env[name]);
afterAll(() => ENV.forEach((name, i) => saved[i] !== undefined && (process.env[name] = saved[i])));

beforeAll(async () => {
  ENV.forEach((name) => delete process.env[name]);
  data = await getListPageData();
});

// ─── Handler returns common key ───────────────────────────────────────────────

describe("ListPageHandler — common key shape", () => {
  test("returns a common key", () => {
    expect(data).toHaveProperty("common");
  });

  test("common has the header and footer", () => {
    expect(data.common.header.logo).toBeTruthy();
    expect(data.common.footer.tagline).toBeTruthy();
  });

  test("every header link has label and href", () => {
    expect(data.common.header.links?.length).toBeGreaterThan(0);
    for (const link of data.common.header.links ?? []) {
      expect(typeof link.label).toBe("string");
      expect(typeof link.href).toBe("string");
    }
  });

  test("common.year is the current calendar year", () => {
    expect(data.common.year).toBe(new Date().getFullYear());
  });
});

// ─── HelloNav reads from props.common ────────────────────────────────────────

describe("HelloNav — reads the header from props.common", () => {
  const common = {
    header: {
      logo: { src: "/logo.svg", alt: "TestApp" },
      links: [{ id: "home", label: "Home", href: "/" }, { id: "docs", label: "Docs", href: "/docs" }],
      cta: { label: "Star", href: "#" },
    },
  };

  test("does not throw when only common is provided (no data)", () => {
    expect(() => HelloNav({ common })).not.toThrow();
  });

  test("does not throw with no props at all", () => {
    expect(() => HelloNav({})).not.toThrow();
  });

  test("does not throw when common is undefined", () => {
    expect(() => HelloNav({ common: undefined })).not.toThrow();
  });
});

// ─── HelloFooter reads from props.common ─────────────────────────────────────

describe("HelloFooter — reads the footer and year from props.common", () => {
  const common = {
    footer: { logo: { src: "/logo.svg", alt: "TestApp" }, tagline: "Fast sites.", copyright: "© {year} Test." },
    year: 2026,
  };

  test("does not throw when only common is provided (no data)", () => {
    expect(() => HelloFooter({ common })).not.toThrow();
  });

  test("does not throw with no props at all", () => {
    expect(() => HelloFooter({})).not.toThrow();
  });

  test("does not throw when common is undefined", () => {
    expect(() => HelloFooter({ common: undefined })).not.toThrow();
  });
});

// ─── common is stable across page variants ───────────────────────────────────

describe("ListPageHandler — common is consistent across pages", () => {
  test("every page in code gets the same header and footer", async () => {
    const commons = await Promise.all(Object.keys(pages).map(async (pageName) => (await getListPageData({ pageName })).common));
    for (const { header, footer } of commons) expect({ header, footer }).toEqual({ header: commons[0]!.header, footer: commons[0]!.footer });
  });
});

describe("ListPageHandler — common.locale", () => {
  test("is the sitemap entry's locale, else the default locale", async () => {
    expect((await getListPageData({ pageName: "home", locale: "ar-ae" })).common.locale).toBe("ar-ae");
    expect((await getListPageData({ pageName: "home" })).common.locale).toBe(DEFAULT_LOCALE);
  });
});
