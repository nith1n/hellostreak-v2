import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import type { SiteData } from "../content/site";
import { directionsUrl, mapEmbedUrl } from "../integrations/maps";
import { siteCommon } from "../lib/siteCommon";
import MapEmbed from "../widgets/MapEmbed";

const DUBAI = { lat: 25.1972, lng: 55.2744 };

let warn: ReturnType<typeof spyOn<Console, "warn">>;
beforeEach(() => {
  warn = spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe("map URLs", () => {
  test("without a key: Google's keyless embed, in the page's language", () => {
    const url = new URL(mapEmbedUrl(DUBAI, { lang: "ar-AE" }));
    expect(url.origin + url.pathname).toBe("https://maps.google.com/maps");
    expect(Object.fromEntries(url.searchParams)).toEqual({ q: "25.1972,55.2744", z: "15", hl: "ar-AE", output: "embed" });
  });

  test("with a key: the Maps Embed API", () => {
    const url = new URL(mapEmbedUrl(DUBAI, { key: "k&y", zoom: 12, lang: "en-AE" }));
    expect(url.origin + url.pathname).toBe("https://www.google.com/maps/embed/v1/place");
    expect(Object.fromEntries(url.searchParams)).toEqual({ key: "k&y", q: "25.1972,55.2744", zoom: "12", language: "en-AE" });
  });

  test("the zoom is a whole number from 1 to 21", () => {
    expect(new URL(mapEmbedUrl(DUBAI, { zoom: 40 })).searchParams.get("z")).toBe("21");
    expect(new URL(mapEmbedUrl(DUBAI, { zoom: 0 })).searchParams.get("z")).toBe("1");
    expect(new URL(mapEmbedUrl(DUBAI, { zoom: 9.6 })).searchParams.get("z")).toBe("10");
  });

  test("directions in Google Maps", () => {
    expect(directionsUrl(DUBAI)).toBe("https://www.google.com/maps/dir/?api=1&destination=25.1972%2C55.2744");
  });
});

// The elements of a widget's tree, without a DOM.
type Node = { type?: unknown; props?: Record<string, unknown> } | string | number | boolean | null | undefined | Node[];
const elements = (node: Node): { type?: unknown; props: Record<string, unknown> }[] => {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object") return [];
  return [{ type: node.type, props: node.props ?? {} }, ...elements(node.props?.children as Node)];
};

const site: SiteData = {
  locations: [
    { id: "a", key: "dubai", name: "Dubai", address: "1 Street", lat: 25.2, lng: 55.3 },
    { id: "b", key: "abu-dhabi", name: "Abu Dhabi", address: "2 Street", lat: 24.5, lng: 54.4 },
  ],
};
// Without the cookie banner unless asked: the map loads with the page.
const common = (locale: "en-ae" | "ar-ae" = "en-ae", googleKey?: string, banner = false) => {
  const base = siteCommon(undefined, locale);
  return { ...base, site, integrations: { ...base.integrations, consent: { banner }, maps: { googleKey } } };
};
const iframeOf = (node: Node) => elements(node).find(({ type }) => type === "iframe")?.props;

describe("MapEmbed", () => {
  test("shows the location's map, keyless without a key, lazily, with directions", () => {
    const tree = MapEmbed({ data: { location: "abu-dhabi", zoom: 15 }, common: common() });
    const iframe = iframeOf(tree);
    expect(String(iframe?.src)).toStartWith("https://maps.google.com/maps?q=24.5%2C54.4");
    expect(iframe?.loading).toBe("lazy");
    expect(iframe?.title).toBe("Map of Abu Dhabi");
    expect(elements(tree).some(({ props }) => props.href === directionsUrl({ lat: 24.5, lng: 54.4 }))).toBe(true);
  });

  test("the first location without a key; the Maps Embed API with a Google key, in the page's language", () => {
    const src = String(iframeOf(MapEmbed({ data: {}, common: common("ar-ae", "KEY") }))?.src);
    expect(src).toStartWith("https://www.google.com/maps/embed/v1/place?key=KEY&q=25.2%2C55.3");
    expect(src).toContain("language=ar-AE");
  });

  test("with the cookie banner, the map waits for consent: no address until then, and a Load map button", () => {
    const tree = MapEmbed({ data: { location: "dubai" }, common: common("en-ae", undefined, true) });
    const iframe = iframeOf(tree);
    expect(iframe?.src).toBeUndefined();
    expect(String(iframe?.["data-src"])).toStartWith("https://maps.google.com/maps?q=25.2%2C55.3");
    const button = elements(tree).find(({ props }) => props.id === "map-load");
    expect(button?.type).toBe("button");
    const script = elements(tree).find(({ props }) => props.id === "map-embed-script");
    expect(script?.props.options).toMatchObject({ cookie: "consent", event: "streak:consent", idSuffix: "" });
    // Directions are a plain link: they work without consent.
    expect(elements(tree).some(({ props }) => props.href === directionsUrl({ lat: 25.2, lng: 55.3 }))).toBe(true);
  });

  test("a second map's ids end with its suffix", () => {
    const tree = MapEmbed({ data: { location: "dubai", idSuffix: "-2" }, common: common("en-ae", undefined, true) });
    const ids = elements(tree).map(({ props }) => props.id).filter(Boolean);
    expect(ids).toEqual(expect.arrayContaining(["map-2", "map-frame-2", "map-consent-2", "map-load-2", "map-embed-script-2"]));
  });

  test("shows nothing for a key no location has, or without data or locations", () => {
    expect(MapEmbed({ data: { location: "dubay" }, common: common() })).toBeNull();
    expect(warn).toHaveBeenCalled();
    expect(MapEmbed({ common: common() })).toBeNull();
    expect(MapEmbed({ data: {}, common: { ...common(), site: {} } })).toBeNull();
  });
});
