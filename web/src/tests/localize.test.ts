import { describe, expect, test } from "bun:test";
import { isLocalized } from "../content/defineWidget";
import { isPerLocale, localize } from "../content/localize";

const fields = {
  heading: { type: "string" },
  note: { type: "text" },
  cta: { type: "link" },
  banner: { type: "image" },
  color: { type: "color" },
  cards: { type: "list", of: { title: { type: "string" }, icon: { type: "string", localized: false } } },
} as const;

describe("localize", () => {
  test("a value per locale gives the locale's; a plain value is the same in every locale", () => {
    const content = { heading: { "en-ae": "Hi", "ar-ae": "مرحباً" }, color: "#fff" };
    expect(localize(fields, content, "en-ae")).toEqual({ heading: "Hi", color: "#fff" });
    expect(localize(fields, content, "ar-ae")).toEqual({ heading: "مرحباً", color: "#fff" });
  });

  test("text a locale has none of is left out, so the widget shows nothing", () => {
    expect(localize(fields, { heading: "Hi", note: { "en-ae": "Only English" } }, "ar-ae")).toEqual({ heading: "Hi" });
  });

  test("an image or video a locale has none of is the default locale's", () => {
    const banner = { "en-ae": { src: "/en.jpg", alt: "Sale" } };
    expect(localize(fields, { banner }, "ar-ae")).toEqual({ banner: { src: "/en.jpg", alt: "Sale" } });
    const both = { "en-ae": { src: "/en.jpg" }, "ar-ae": { src: "/ar.jpg" } };
    expect(localize(fields, { banner: both }, "ar-ae")).toEqual({ banner: { src: "/ar.jpg" } });
  });

  test("a link's label is translated and its href shared; no label, no link", () => {
    const cta = { label: { "en-ae": "Go", "ar-ae": "اذهب" }, href: "/go" };
    expect(localize(fields, { cta }, "ar-ae")).toEqual({ cta: { label: "اذهب", href: "/go" } });
    expect(localize(fields, { cta: { label: { "en-ae": "Go" }, href: "/go" } }, "ar-ae")).toEqual({});
  });

  test("a list's items are the same in every locale, each with its fields in the locale", () => {
    const cards = [{ id: "a", title: { "en-ae": "One", "ar-ae": "واحد" }, icon: "⚡" }];
    expect(localize(fields, { cards }, "ar-ae")).toEqual({ cards: [{ id: "a", title: "واحد", icon: "⚡" }] });
  });

  test("objects that aren't per locale are values", () => {
    expect(isPerLocale({ "en-ae": "x" })).toBe(true);
    expect(isPerLocale({ src: "/a.jpg" })).toBe(false);
    expect(isPerLocale({ "en-ae": "x", src: "y" })).toBe(false);
    expect(isPerLocale({})).toBe(false);
    expect(isPerLocale(["x"])).toBe(false);
  });
});

test("which fields differ per locale", () => {
  expect(["string", "text", "strings", "image", "video"].every((type) => isLocalized({ type } as never))).toBe(true);
  expect(["link", "number", "boolean", "color", "date"].some((type) => isLocalized({ type } as never))).toBe(false);
  expect(isLocalized({ type: "string", localized: false })).toBe(false);
  expect(isLocalized({ type: "color", localized: true })).toBe(true);
  expect(isLocalized({ type: "list", of: {} })).toBe(false);
});
