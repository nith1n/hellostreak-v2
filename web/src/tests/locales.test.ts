import { describe, expect, test } from "bun:test";
import { DEFAULT_LOCALE, LOCALE_CODE, LOCALES, dirOf, htmlLang, isLocale, localePath } from "../content/locales";

describe("locales", () => {
  test("each code is a lowercase language, or a language and region", () => {
    for (const locale of LOCALES) expect(locale).toMatch(LOCALE_CODE);
    for (const bad of ["EN", "en_ae", "en-AE", "english", "en-"]) expect(bad).not.toMatch(LOCALE_CODE);
  });

  test("are listed once, and include the default", () => {
    expect(new Set(LOCALES).size).toBe(LOCALES.length);
    expect(isLocale(DEFAULT_LOCALE)).toBe(true);
  });

  test("the default locale's URLs have no prefix, the others start with their code", () => {
    expect(localePath(DEFAULT_LOCALE, "/")).toBe("/");
    expect(localePath(DEFAULT_LOCALE, "/about")).toBe("/about");
    expect(localePath("ar-ae", "/")).toBe("/ar-ae");
    expect(localePath("ar-ae", "/blog/first")).toBe("/ar-ae/blog/first");
  });

  test("direction and lang attribute", () => {
    expect(dirOf("ar-ae")).toBe("rtl");
    expect(dirOf("he")).toBe("rtl");
    expect(dirOf("en-ae")).toBe("ltr");
    expect(htmlLang("ar-ae")).toBe("ar-AE");
    expect(htmlLang("en")).toBe("en");
  });
});
