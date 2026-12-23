// Where content comes from without a CMS: code. Each CMS has its own tests (sanity.test.ts).
import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { listPage } from "../content/definePage";
import { footer } from "../content/footer";
import { header } from "../content/header";
import { codeSitePages } from "../content/pages";
import { home } from "../content/pages/home";
import { site } from "../content/site";
import { strings } from "../content/strings";
import { getCmsPageList, getListPage, getPage, getSite, getSitePages, getSiteParts, withCodeStrings } from "../source";

const savedCms = process.env.CMS;
let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, "fetch">>;

beforeEach(() => {
  delete process.env.CMS;
  fetchSpy = spyOn(globalThis, "fetch");
});

afterEach(() => {
  fetchSpy.mockRestore();
  if (savedCms === undefined) delete process.env.CMS;
  else process.env.CMS = savedCms;
});

describe("without a CMS", () => {
  test("a page comes from code, without a request", async () => {
    const code = (await getListPage("home", home, "en-ae"))!;
    expect(code.head).toEqual(listPage(home, "en-ae").head);
    expect(code.widgets.map(({ id }) => id)).toEqual(listPage(home, "en-ae").widgets.map(({ id }) => id));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("the header, footer, strings and site settings come from code", async () => {
    expect(await getSiteParts()).toEqual({ header, footer, strings, site });
    expect(await getSite()).toEqual(site);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("the only pages are the ones in code", async () => {
    expect(await getCmsPageList()).toEqual([]);
    expect(await getPage("abc-123", "en-ae")).toBeUndefined();
    expect(await getSitePages()).toEqual(codeSitePages());
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("CMS=none is the same as no CMS", async () => {
    process.env.CMS = "none";
    expect(await getSiteParts()).toEqual({ header, footer, strings, site });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("a CMS that doesn't exist is an error", async () => {
    process.env.CMS = "wordpress";
    await expect(getListPage("home", home, "en-ae")).rejects.toThrow(/CMS="wordpress" is not one of: .*none/);
  });
});

test("a UI string the CMS has no text for, in a locale or at all, comes from code", () => {
  const read = withCodeStrings({ menuToggle: { "en-ae": "Menu" }, languages: { "ar-ae": "لغات" } });
  expect(read.menuToggle).toEqual({ "en-ae": "Menu", "ar-ae": (strings.menuToggle as Record<string, string>)["ar-ae"] });
  expect(read.languages).toEqual({ "en-ae": (strings.languages as Record<string, string>)["en-ae"], "ar-ae": "لغات" });
  expect(read.getDirections).toEqual(strings.getDirections);
});
