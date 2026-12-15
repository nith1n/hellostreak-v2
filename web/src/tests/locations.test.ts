import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import type { SiteData } from "../content/site";
import { directionsUrl, mailtoHref, telHref, whatsappHref } from "../integrations/maps";
import { siteCommon } from "../lib/siteCommon";
import Locations from "../widgets/Locations";

let warn: ReturnType<typeof spyOn<Console, "warn">>;
beforeEach(() => {
  warn = spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

// The elements of a widget's tree, without a DOM.
type Node = { type?: unknown; props?: Record<string, unknown> } | string | number | boolean | null | undefined | Node[];
const elements = (node: Node): { type?: unknown; props: Record<string, unknown> }[] => {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object") return [];
  return [{ type: node.type, props: node.props ?? {} }, ...elements(node.props?.children as Node)];
};

const site: SiteData = {
  phone: "+971 4 111 1111",
  whatsapp: "971501111111",
  email: "hi@acme.example",
  locations: [
    { id: "a", key: "dubai", name: "Dubai", address: "1 Street", lat: 25.2, lng: 55.3 },
    {
      id: "b",
      key: "abu-dhabi",
      name: "Abu Dhabi",
      address: "2 Street",
      lat: 24.5,
      lng: 54.4,
      phone: "+971 2 222 2222",
      whatsapp: "971502222222",
      email: "abudhabi@acme.example",
    },
  ],
};
const common = { ...siteCommon(), site };
const cards = (node: Node) =>
  elements(node)
    .filter(({ type }) => type === "article")
    .map(({ props }) => props["data-location"]);
const hrefs = (node: Node) => elements(node).flatMap(({ props }) => (props.href ? [props.href] : []));

describe("contact links", () => {
  test("phone, WhatsApp and email", () => {
    expect(telHref("+971 4 (123) 45-67")).toBe("tel:+97141234567");
    expect(whatsappHref("+971 50-123 4567")).toBe("https://wa.me/971501234567");
    expect(mailtoHref(" hi@example.com ")).toBe("mailto:hi@example.com");
  });
});

describe("Locations", () => {
  test("every location without keys; with keys, theirs in that order, leaving out a key no location has", () => {
    expect(cards(Locations({ data: {}, common }))).toEqual(["dubai", "abu-dhabi"]);
    expect(cards(Locations({ data: { locations: ["abu-dhabi", "nowhere", "dubai"] }, common }))).toEqual([
      "abu-dhabi",
      "dubai",
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test("links to call, WhatsApp and email (the location's own, else the site's), and directions in Google Maps", () => {
    expect(hrefs(Locations({ data: { locations: ["dubai"] }, common }))).toEqual([
      "tel:+97141111111",
      "https://wa.me/971501111111",
      "mailto:hi@acme.example",
      directionsUrl({ lat: 25.2, lng: 55.3 }),
    ]);
    expect(hrefs(Locations({ data: { locations: ["abu-dhabi"] }, common }))).toEqual([
      "tel:+97122222222",
      "https://wa.me/971502222222",
      "mailto:abudhabi@acme.example",
      directionsUrl({ lat: 24.5, lng: 54.4 }),
    ]);
  });

  test("the directions button says which location it is for, and that it opens a new tab", () => {
    const button = elements(Locations({ data: { locations: ["abu-dhabi"] }, common })).find(
      ({ props }) => props.href === directionsUrl({ lat: 24.5, lng: 54.4 }),
    );
    expect(button?.props["aria-label"]).toBe("Get directions to Abu Dhabi (opens in a new tab)");
    expect(button?.props.target).toBe("_blank");
  });

  test("no contact buttons the site settings have no value for", () => {
    const bare = { ...common, site: { locations: site.locations } };
    expect(hrefs(Locations({ data: { locations: ["dubai"] }, common: bare }))).toEqual([directionsUrl({ lat: 25.2, lng: 55.3 })]);
  });

  test("shows nothing without locations or data", () => {
    expect(Locations({ data: {}, common: { ...common, site: {} } })).toBeNull();
    expect(Locations({ common })).toBeNull();
  });
});
