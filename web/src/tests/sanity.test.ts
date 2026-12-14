import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { home } from "../content/pages/home";
import { definePage, listPage, use } from "../content/definePage";
import getListPageData from "../handlers/ListPageHandler";
import { footer } from "../content/footer";
import { header } from "../content/header";
import { strings } from "../content/strings";
import getCommonData from "../handlers/CommonHandler";
import { LOCALES } from "../content/locales";
import { getCmsPageList, getSiteParts, getListPage, getPage, getSitePages } from "../source";
import { sanity } from "../sources/sanity";

const ENV = ["CMS", "SANITY_PROJECT_ID", "SANITY_DATASET"] as const;
const saved = ENV.map((name) => process.env[name]);
let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, "fetch">>;
let warn: ReturnType<typeof spyOn<Console, "warn">>;

const respond = (result: unknown, status = 200) =>
  fetchSpy.mockImplementation((async () => Response.json({ result }, { status })) as unknown as typeof fetch);

beforeEach(() => {
  process.env.CMS = "sanity";
  process.env.SANITY_PROJECT_ID = "project";
  process.env.SANITY_DATASET = "dataset";
  fetchSpy = spyOn(globalThis, "fetch");
  warn = spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  fetchSpy.mockRestore();
  warn.mockRestore();
  ENV.forEach((name, i) => {
    if (saved[i] === undefined) delete process.env[name];
    else process.env[name] = saved[i];
  });
});

const page = definePage({
  PageHead: { title: "Code", description: "Code" },
  HelloBanner: { heading: "Code" },
  MoreBanner: use("HelloBanner", { heading: "Code 2" }),
});

const IMAGE = { _type: "image", asset: { _type: "reference", _ref: "image-abc123-600x400-jpg" } };
const item = { _key: "k1", _type: "item", title: "T", description: "D", image: { ...IMAGE, alt: "A" } };
const features = { _key: "f", _type: "helloFeatures", heading: "CMS", features: [item] };
const pageHead = { _type: "pageHead", title: "CMS", description: "CMS" };

describe("choosing the source", () => {
  test("code, without a request, when no CMS is selected", async () => {
    delete process.env.CMS;
    const code = (await getListPage("home", home, "en-ae"))!;
    expect(code.head).toEqual(listPage(home, "en-ae").head);
    expect(code.widgets.map(({ id }) => id)).toEqual(listPage(home, "en-ae").widgets.map(({ id }) => id));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("code, with a warning, when the page is not published", async () => {
    respond(null);
    expect((await getListPage("home", page, "en-ae"))!.head).toEqual({ title: "Code", description: "Code" });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test("an unreachable or failing Sanity is an error", async () => {
    respond(null, 500);
    expect(getListPage("home", home, "en-ae")).rejects.toThrow("500");
  });

  test("code, without a request, when CMS is none, even with Sanity's values set", async () => {
    process.env.CMS = "none";
    expect((await getListPage("home", home, "en-ae"))!.head).toEqual(listPage(home, "en-ae").head);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("a CMS that doesn't exist is an error", async () => {
    process.env.CMS = "wordpress";
    expect(getListPage("home", home, "en-ae")).rejects.toThrow('CMS="wordpress" is not one of: sanity, none');
  });

  test("Sanity without its project id or dataset is an error", async () => {
    delete process.env.SANITY_PROJECT_ID;
    expect(getListPage("home", home, "en-ae")).rejects.toThrow("CMS=sanity needs SANITY_PROJECT_ID");
    delete process.env.SANITY_DATASET;
    expect(getListPage("home", home, "en-ae")).rejects.toThrow("SANITY_PROJECT_ID and SANITY_DATASET");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("asks for the published page", async () => {
    respond(null);
    await getListPage("home", home, "en-ae");
    const url = new URL(String(fetchSpy.mock.calls[0]?.[0]));
    expect(url.pathname).toEndWith("/data/query/dataset");
    expect(url.searchParams.get("$id")).toBe('"home"');
    expect(url.searchParams.get("perspective")).toBe("published");
  });
});

describe("Sanity's widget list", () => {
  test("becomes the page's widgets, in Sanity's order", async () => {
    respond({
      pageHead,
      widgets: [
        features,
        { _key: "b1", _type: "helloBanner", heading: "CMS", cta: { label: "Go", href: "/go", _type: "x" }, backgroundImage: IMAGE },
        { _key: "b2", _type: "helloBanner", heading: "Again" },
      ],
    });
    const image = { src: "https://cdn.sanity.io/images/project/dataset/abc123-600x400.jpg", width: 600, height: 400 };
    expect(await getListPage("x", page, "en-ae"))!.toEqual({
      head: { title: "CMS", description: "CMS" },
      widgets: [
        { id: "f", type: "HelloFeatures", data: { heading: "CMS", features: [{ id: "k1", title: "T", description: "D", image: { ...image, alt: "A" } }] } },
        { id: "b1", type: "HelloBanner", data: { heading: "CMS", cta: { label: "Go", href: "/go" }, backgroundImage: image } },
        { id: "b2", type: "HelloBanner", data: { heading: "Again", idSuffix: "-b2" } },
      ],
    });
    expect(warn).not.toHaveBeenCalled();
  });

  test("a widget removed in Sanity stays removed; an empty list is an empty page", async () => {
    respond({ pageHead, widgets: [] });
    expect((await getListPage("x", page, "en-ae"))!.widgets).toEqual([]);
  });

  test("an emptied optional field stays empty, with no value from code", async () => {
    respond({ pageHead, widgets: [{ _key: "b", _type: "helloBanner", heading: "CMS", cta: null, subheading: "" }] });
    expect((await getListPage("x", page, "en-ae"))!.widgets[0]?.data).toEqual({ heading: "CMS" });
  });

  test("images and videos: URLs and sizes from their files, and only the parts that are filled in", async () => {
    const VIDEO = { _type: "file", asset: { _type: "reference", _ref: "file-vid1-mp4" } };
    respond([
      {
        _id: "media",
        noFile: { _type: "image", alt: "Only alt" },
        decoration: { ...IMAGE, alt: "" },
        clip: { ...VIDEO, poster: IMAGE, title: "Tour" },
        bare: VIDEO,
      },
    ]);
    const fields = {
      noFile: { type: "image" },
      decoration: { type: "image" },
      clip: { type: "video" },
      bare: { type: "video" },
    } as const;
    const cdn = "https://cdn.sanity.io";
    expect((await sanity.getDocuments({ media: fields })).media).toEqual({
      decoration: { src: `${cdn}/images/project/dataset/abc123-600x400.jpg`, width: 600, height: 400 },
      clip: {
        src: `${cdn}/files/project/dataset/vid1.mp4`,
        poster: `${cdn}/images/project/dataset/abc123-600x400.jpg`,
        title: "Tour",
      },
      bare: { src: `${cdn}/files/project/dataset/vid1.mp4` },
    });
  });

  test("a widget code doesn't have is left out, with a warning", async () => {
    respond({ pageHead, widgets: [{ _key: "g", _type: "gone" }, features] });
    expect((await getListPage("x", page, "en-ae"))!.widgets.map(({ id }) => id)).toEqual(["f"]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test("a page without a page head or list yet takes them from code, with warnings", async () => {
    respond({ HelloBanner: { heading: "old shape" } });
    const data = (await getListPage("x", page, "en-ae"))!;
    expect(data.head).toEqual({ title: "Code", description: "Code" });
    expect(data.widgets.map(({ id }) => id)).toEqual(["HelloBanner", "MoreBanner"]);
    expect(data.widgets[1]?.data).toMatchObject({ idSuffix: "-MoreBanner" });
    expect(warn).toHaveBeenCalledTimes(2);
  });
});

describe("handlers", () => {
  test("/ reads Sanity", async () => {
    respond({ pageHead, widgets: [{ _key: "b", _type: "helloBanner", heading: "CMS" }] });
    const homeData = (await getListPageData({ pageName: "home", widgets: [{ id: "b", type: "HelloBanner" }] })) as Record<string, unknown>;
    expect(homeData.b).toEqual({ heading: "CMS" });
    expect(homeData.PageHead).toEqual({ title: "CMS", description: "CMS" });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
  });

  test("/ warns when the list no longer matches the sitemap", async () => {
    respond({ pageHead, widgets: [] });
    await getListPageData({ pageName: "home", widgets: [{ id: "b", type: "HelloBanner" }] });
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("the header, footer and strings", () => {
  const LOGO = { _type: "image", asset: { _type: "reference", _ref: "image-logo1-32x32-svg" } };
  const cmsHeader = {
    _id: "header",
    _type: "header",
    logo: { ...LOGO, alt: "CMS" },
    links: [{ _key: "l1", _type: "item", label: "Blog", href: "/blog" }],
    cta: { label: "Go", href: "/go" },
  };
  const cmsFooter = { _id: "footer", _type: "footer", tagline: "CMS tagline", copyright: "© {year} CMS", builtWith: "" };
  const cmsStrings = { _id: "strings", _type: "strings", menuToggle: { en_ae: "Menu", ar_ae: "القائمة" } };

  test("come from code, without a request, when no CMS is selected", async () => {
    delete process.env.CMS;
    expect(await getSiteParts()).toEqual({ header, footer, strings });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("are read from Sanity in one request for both published documents", async () => {
    respond([cmsHeader, cmsFooter, cmsStrings]);
    expect(await getSiteParts()).toEqual({
      header: {
        logo: { src: "https://cdn.sanity.io/images/project/dataset/logo1-32x32.svg", alt: "CMS", width: 32, height: 32 },
        links: [{ id: "l1", label: "Blog", href: "/blog" }],
        cta: { label: "Go", href: "/go" },
      },
      // An emptied field stays empty, with no value from code.
      footer: { tagline: "CMS tagline", copyright: "© {year} CMS" },
      strings: { menuToggle: { "en-ae": "Menu", "ar-ae": "القائمة" } },
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const url = new URL(String(fetchSpy.mock.calls[0]?.[0]));
    expect(url.searchParams.get("$ids")).toBe('["header","footer","strings"]');
    expect(url.searchParams.get("perspective")).toBe("published");
    expect(warn).not.toHaveBeenCalled();
  });

  test("one that isn't published comes from code, with a warning", async () => {
    respond([cmsHeader]);
    const { header: read, footer: fromCode, strings: stringsFromCode } = await getSiteParts();
    expect(read.logo?.alt).toBe("CMS");
    expect(fromCode).toEqual(footer);
    expect(stringsFromCode).toEqual(strings);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  test("a failing Sanity is an error", async () => {
    respond(null, 500);
    expect(getSiteParts()).rejects.toThrow("500");
  });

  test("CommonHandler passes them on", async () => {
    respond([cmsHeader, cmsFooter]);
    expect((await getCommonData()).footer.tagline).toBe("CMS tagline");
  });
});

describe("pages made in the CMS", () => {
  const cmsPage = {
    _id: "abc-123",
    _type: "page",
    title: "Pricing",
    description: "What it costs",
    slug: { _type: "slug", current: "pricing" },
    widgets: [{ _key: "b", _type: "helloBanner", heading: "Plans" }, { _key: "b2", _type: "helloBanner", heading: "More" }],
  };

  test("are read by document id, with their metadata as the page head", async () => {
    respond(cmsPage);
    const page = await getPage("abc-123", "en-ae");
    expect(page?.head).toEqual({ title: "Pricing", description: "What it costs" });
    expect(page?.widgets.map(({ id, data }) => [id, data])).toEqual([
      ["b", { heading: "Plans" }],
      ["b2", { heading: "More", idSuffix: "-b2" }],
    ]);
    expect(new URL(String(fetchSpy.mock.calls[0]?.[0])).searchParams.get("$id")).toBe('"abc-123"');
  });

  test("a new page with no widgets yet is empty, with nothing from code", async () => {
    respond({ _id: "new", _type: "page", title: "New" });
    expect(await getPage("new", "en-ae")).toEqual({ head: { title: "New" }, widgets: [] });
    expect(warn).not.toHaveBeenCalled();
  });

  test("are listed by id and slug, from the published pages", async () => {
    respond([{ id: "abc-123", slug: "pricing" }]);
    expect(await getCmsPageList()).toEqual([{ id: "abc-123", slug: "pricing" }]);
    const url = new URL(String(fetchSpy.mock.calls[0]?.[0]));
    expect(url.searchParams.get("query")).toContain('_type == "page"');
    expect(url.searchParams.get("perspective")).toBe("published");
  });

  test("don't exist without a CMS", async () => {
    delete process.env.CMS;
    expect(await getCmsPageList()).toEqual([]);
    expect(await getPage("abc-123", "en-ae")).toBeUndefined();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("the handler renders one from the sitemap's pageName", async () => {
    respond(cmsPage);
    const data = (await getListPageData({
      pageName: "abc-123",
      widgets: [{ id: "b", type: "HelloBanner" }, { id: "b2", type: "HelloBanner" }],
    })) as Record<string, unknown>;
    expect(data.PageHead).toEqual({ title: "Pricing", description: "What it costs" });
    expect(data.b2).toEqual({ heading: "More", idSuffix: "-b2" });
    expect(warn).not.toHaveBeenCalled();
  });

  test("the handler warns about a page that is no longer published", async () => {
    respond(null);
    const data = (await getListPageData({ pageName: "gone", widgets: [] })) as Record<string, unknown>;
    expect(data.PageHead).toEqual({});
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("translations in Sanity", () => {
  test("a translated field is read per locale, and each page gets its locale's values", async () => {
    respond({
      locales: ["en-ae", "ar-ae"],
      pageHead: { _type: "pageHead", title: { en_ae: "Home", ar_ae: "الرئيسية" }, description: { en_ae: "D" } },
      widgets: [
        {
          _key: "b",
          _type: "helloBanner",
          heading: { en_ae: "Hello", ar_ae: "مرحباً" },
          cta: { label: { en_ae: "Go", ar_ae: "اذهب" }, href: "/about" },
          backgroundImage: { en_ae: IMAGE, ar_ae: { _type: "image" } },
          accentColor: "#fff",
        },
      ],
    });
    const raw = (await sanity.getListPage("home"))!;
    expect(raw.locales).toEqual(["en-ae", "ar-ae"]);
    expect(raw.widgets?.[0]?.data).toMatchObject({ heading: { "en-ae": "Hello", "ar-ae": "مرحباً" }, accentColor: "#fff" });

    const ar = (await getListPage("home", home, "ar-ae"))!;
    expect(ar.head).toEqual({ title: "الرئيسية" });
    expect(ar.widgets[0]?.data).toEqual({
      heading: "مرحباً",
      cta: { label: "اذهب", href: "/about" },
      // No Arabic image: the default locale's.
      backgroundImage: { src: "https://cdn.sanity.io/images/project/dataset/abc123-600x400.jpg", width: 600, height: 400 },
      accentColor: "#fff",
    });
  });

  test("a value stored before the field was translated is the same in every locale", async () => {
    respond({ pageHead, widgets: [{ _key: "b", _type: "helloBanner", heading: "Plain" }] });
    expect((await getListPage("home", home, "ar-ae"))!.widgets[0]?.data).toEqual({ heading: "Plain" });
  });

  test("a page isn't there in a locale its Locales field doesn't tick", async () => {
    respond({ locales: ["en-ae"], pageHead, widgets: [] });
    expect(await getListPage("home", home, "ar-ae")).toBeUndefined();
    expect(await getListPage("home", home, "en-ae")).toBeDefined();
    respond({ _id: "p", _type: "page", locales: ["ar-ae"], title: { ar_ae: "صفحة" } });
    expect(await getPage("p", "en-ae")).toBeUndefined();
    expect((await getPage("p", "ar-ae"))?.head).toEqual({ title: "صفحة" });
  });

  test("the site's pages for links have their locales from Sanity", async () => {
    fetchSpy.mockImplementation((async (url: string) => {
      const query = new URL(url).searchParams.get("query") ?? "";
      const result = query.includes('_type == "page"')
        ? [{ id: "p", slug: "pricing", locales: ["en-ae"] }, { id: "q", slug: "offers" }]
        : [{ id: "about", locales: ["en-ae"] }];
      return Response.json({ result });
    }) as unknown as typeof fetch);
    const pages = await getSitePages();
    expect(pages.find(({ url }) => url === "/about")?.locales).toEqual(["en-ae"]);
    expect(pages.find(({ url }) => url === "/docs")?.locales).toEqual(LOCALES);
    expect(pages.find(({ url }) => url === "/pricing")?.locales).toEqual(["en-ae"]);
    expect(pages.find(({ url }) => url === "/offers")?.locales).toEqual(LOCALES);
  });
});
