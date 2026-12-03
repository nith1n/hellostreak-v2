import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { home } from "../content/home";
import { definePage, listPage, use } from "../content/definePage";
import getHomeData from "../handlers/HomeDataHandler";
import getHomePage from "../handlers/HomePageHandler";
import { footer } from "../content/footer";
import { header } from "../content/header";
import getCommonData from "../handlers/CommonHandler";
import { getHeaderAndFooter, getListPage } from "../source";

const ENV = ["SANITY_PROJECT_ID", "SANITY_DATASET"] as const;
const saved = ENV.map((name) => process.env[name]);
let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, "fetch">>;
let warn: ReturnType<typeof spyOn<Console, "warn">>;

const respond = (result: unknown, status = 200) =>
  fetchSpy.mockImplementation((async () => Response.json({ result }, { status })) as unknown as typeof fetch);

beforeEach(() => {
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
const item = { _key: "k1", _type: "item", title: "T", description: "D", image: IMAGE, imageAlt: "A" };
const features = { _key: "f", _type: "helloFeatures", heading: "CMS", features: [item] };
const pageHead = { _type: "pageHead", title: "CMS", description: "CMS" };

describe("choosing the source", () => {
  test("code, without a request, when Sanity is not configured", async () => {
    delete process.env.SANITY_PROJECT_ID;
    const code = await getListPage("home", home);
    expect(code.head).toEqual(listPage(home).head);
    expect(code.widgets.map(({ id }) => id)).toEqual(listPage(home).widgets.map(({ id }) => id));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("code, with a warning, when the page is not published", async () => {
    respond(null);
    expect((await getListPage("home", page)).head).toEqual({ title: "Code", description: "Code" });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test("an unreachable or failing Sanity is an error", async () => {
    respond(null, 500);
    expect(getListPage("home", home)).rejects.toThrow("500");
  });

  test("a project without a dataset is an error", async () => {
    delete process.env.SANITY_DATASET;
    expect(getListPage("home", home)).rejects.toThrow("SANITY_DATASET");
  });

  test("asks for the published page", async () => {
    respond(null);
    await getListPage("home", home);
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
    const image = "https://cdn.sanity.io/images/project/dataset/abc123-600x400.jpg";
    expect(await getListPage("x", page)).toEqual({
      head: { title: "CMS", description: "CMS" },
      widgets: [
        { id: "f", type: "HelloFeatures", data: { heading: "CMS", features: [{ id: "k1", title: "T", description: "D", image, imageAlt: "A" }] } },
        { id: "b1", type: "HelloBanner", data: { heading: "CMS", cta: { label: "Go", href: "/go" }, backgroundImage: image } },
        { id: "b2", type: "HelloBanner", data: { heading: "Again", idSuffix: "-b2" } },
      ],
    });
    expect(warn).not.toHaveBeenCalled();
  });

  test("a widget removed in Sanity stays removed; an empty list is an empty page", async () => {
    respond({ pageHead, widgets: [] });
    expect((await getListPage("x", page)).widgets).toEqual([]);
  });

  test("an emptied optional field stays empty, with no value from code", async () => {
    respond({ pageHead, widgets: [{ _key: "b", _type: "helloBanner", heading: "CMS", cta: null, subheading: "" }] });
    expect((await getListPage("x", page)).widgets[0]?.data).toEqual({ heading: "CMS" });
  });

  test("a widget code doesn't have is left out, with a warning", async () => {
    respond({ pageHead, widgets: [{ _key: "g", _type: "gone" }, features] });
    expect((await getListPage("x", page)).widgets.map(({ id }) => id)).toEqual(["f"]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test("a page without a page head or list yet takes them from code, with warnings", async () => {
    respond({ HelloBanner: { heading: "old shape" } });
    const data = await getListPage("x", page);
    expect(data.head).toEqual({ title: "Code", description: "Code" });
    expect(data.widgets.map(({ id }) => id)).toEqual(["HelloBanner", "MoreBanner"]);
    expect(data.widgets[1]?.data).toMatchObject({ idSuffix: "-MoreBanner" });
    expect(warn).toHaveBeenCalledTimes(2);
  });
});

describe("handlers", () => {
  test("/ reads Sanity; docs and about don't", async () => {
    respond({ pageHead, widgets: [{ _key: "b", _type: "helloBanner", heading: "CMS" }] });
    const homeData = (await getHomePage({ widgets: [{ id: "b", type: "HelloBanner" }] })) as Record<string, unknown>;
    expect(homeData.b).toEqual({ heading: "CMS" });
    expect(homeData.PageHead).toEqual({ title: "CMS", description: "CMS" });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
    expect((await getHomeData({ pageName: "docs" })).HelloBanner.heading).toBe("Read the docs.");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  test("/ warns when the list no longer matches the sitemap", async () => {
    respond({ pageHead, widgets: [] });
    await getHomePage({ widgets: [{ id: "b", type: "HelloBanner" }] });
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("the header and footer", () => {
  const LOGO = { _type: "image", asset: { _type: "reference", _ref: "image-logo1-32x32-svg" } };
  const cmsHeader = {
    _id: "header",
    _type: "header",
    logo: LOGO,
    logoAlt: "CMS",
    links: [{ _key: "l1", _type: "item", label: "Blog", href: "/blog" }],
    cta: { label: "Go", href: "/go" },
  };
  const cmsFooter = { _id: "footer", _type: "footer", tagline: "CMS tagline", copyright: "© {year} CMS", builtWith: "" };

  test("come from code, without a request, when Sanity is not configured", async () => {
    delete process.env.SANITY_PROJECT_ID;
    expect(await getHeaderAndFooter()).toEqual({ header, footer });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("are read from Sanity in one request for both published documents", async () => {
    respond([cmsHeader, cmsFooter]);
    expect(await getHeaderAndFooter()).toEqual({
      header: {
        logo: "https://cdn.sanity.io/images/project/dataset/logo1-32x32.svg",
        logoAlt: "CMS",
        links: [{ id: "l1", label: "Blog", href: "/blog" }],
        cta: { label: "Go", href: "/go" },
      },
      // An emptied field stays empty, with no value from code.
      footer: { tagline: "CMS tagline", copyright: "© {year} CMS" },
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const url = new URL(String(fetchSpy.mock.calls[0]?.[0]));
    expect(url.searchParams.get("$ids")).toBe('["header","footer"]');
    expect(url.searchParams.get("perspective")).toBe("published");
    expect(warn).not.toHaveBeenCalled();
  });

  test("one that isn't published comes from code, with a warning", async () => {
    respond([cmsHeader]);
    const { header: read, footer: fromCode } = await getHeaderAndFooter();
    expect(read.logoAlt).toBe("CMS");
    expect(fromCode).toEqual(footer);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test("a failing Sanity is an error", async () => {
    respond(null, 500);
    expect(getHeaderAndFooter()).rejects.toThrow("500");
  });

  test("CommonHandler passes them on", async () => {
    respond([cmsHeader, cmsFooter]);
    expect((await getCommonData()).footer.tagline).toBe("CMS tagline");
  });
});
