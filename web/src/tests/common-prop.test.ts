/**
 * Tests for the handler `common` key contract.
 *
 * HomeDataHandler returns a `common` key — Streak passes this as props.common
 * to every widget on the page, giving all widgets access to shared data
 * (header, footer, year) without repeating it in each widget's own key.
 *
 * Run with:  bun test
 */

import { describe, test, expect, beforeAll } from "bun:test";
import getHomeData from "../handlers/HomeDataHandler";
import HelloFooter from "../widgets/HelloFooter";
import HelloNav from "../widgets/HelloNav";

let data: Awaited<ReturnType<typeof getHomeData>>;

beforeAll(async () => {
  data = await getHomeData();
});

// ─── Handler returns common key ───────────────────────────────────────────────

describe("HomeDataHandler — common key shape", () => {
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
      logo: "/logo.svg",
      logoAlt: "TestApp",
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
    footer: { logo: "/logo.svg", logoAlt: "TestApp", tagline: "Fast sites.", copyright: "© {year} Test." },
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

describe("HomeDataHandler — common is consistent across page variants", () => {
  test("all page variants return the same header and footer", async () => {
    const home  = await getHomeData({ pageName: "home" });
    const docs  = await getHomeData({ pageName: "docs" });
    const about = await getHomeData({ pageName: "about" });

    expect(home.common).toEqual(docs.common);
    expect(home.common).toEqual(about.common);
  });
});
