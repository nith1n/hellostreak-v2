import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import type { SiteData } from "../content/site";
import { whatsappHref } from "../integrations/maps";
import { whatsappButtonNumber } from "../lib/site";
import { siteCommon } from "../lib/siteCommon";
import WhatsAppButton from "../widgets/WhatsAppButton";

let warn: ReturnType<typeof spyOn<Console, "warn">>;
beforeEach(() => {
  warn = spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

const locations: SiteData["locations"] = [
  { id: "a", key: "dubai", name: "Dubai", address: "1 Street", lat: 25.2, lng: 55.3 },
  { id: "b", key: "abu-dhabi", name: "Abu Dhabi", address: "2 Street", lat: 24.5, lng: 54.4, whatsapp: "971 50 222 2222" },
];

describe("the WhatsApp button's number", () => {
  test("none while the button is off", () => {
    expect(whatsappButtonNumber({ whatsapp: "971501111111" })).toBeUndefined();
    expect(whatsappButtonNumber(undefined)).toBeUndefined();
  });

  test("the site's, else the first location's that has one", () => {
    expect(whatsappButtonNumber({ whatsappButton: true, whatsapp: "971501111111", locations })).toBe("971501111111");
    expect(whatsappButtonNumber({ whatsappButton: true, locations })).toBe("971 50 222 2222");
    expect(whatsappButtonNumber({ whatsappButton: true, locations: locations.slice(0, 1) })).toBeUndefined();
  });

  test("the chosen location's, else the site's; an unknown key warns", () => {
    const site = { whatsappButton: true, whatsapp: "971501111111", locations };
    expect(whatsappButtonNumber({ ...site, whatsappLocation: "abu-dhabi" })).toBe("971 50 222 2222");
    expect(whatsappButtonNumber({ ...site, whatsappLocation: "dubai" })).toBe("971501111111");
    expect(whatsappButtonNumber({ ...site, whatsappLocation: "dubay" })).toBe("971501111111");
    expect(warn).toHaveBeenCalled();
  });
});

describe("WhatsApp links", () => {
  test("digits only, with a message typed in when given", () => {
    expect(whatsappHref("+971 50 222 2222")).toBe("https://wa.me/971502222222");
    expect(whatsappHref("971502222222", "  ")).toBe("https://wa.me/971502222222");
    expect(whatsappHref("971502222222", "Hi & hello?")).toBe("https://wa.me/971502222222?text=Hi+%26+hello%3F");
  });
});

type Node = { type?: unknown; props?: Record<string, unknown> } | string | number | boolean | null | undefined | Node[];
const elements = (node: Node): { type?: unknown; props: Record<string, unknown> }[] => {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object") return [];
  return [{ type: node.type, props: node.props ?? {} }, ...elements(node.props?.children as Node)];
};

const common = (site: SiteData, locale: "en-ae" | "ar-ae" = "en-ae") => ({ ...siteCommon(undefined, locale), site });

describe("WhatsAppButton", () => {
  test("a link to the chat that opens a new tab, labelled for screen readers in the page's language", () => {
    const tree = WhatsAppButton({
      common: common({ whatsappButton: true, whatsapp: "971501111111", whatsappMessage: "مرحبا" }, "ar-ae"),
    });
    const link = elements(tree as Node).find(({ props }) => props.id === "whatsapp-button")?.props;
    expect(link?.href).toBe(`https://wa.me/971501111111?text=${encodeURIComponent("مرحبا")}`);
    expect(link?.target).toBe("_blank");
    expect(link?.rel).toBe("noopener noreferrer");
    expect(link?.["aria-label"]).toBe("تحدّث معنا على واتساب (يُفتح في علامة تبويب جديدة)");
    expect(String(link?.className)).toContain("end-4");
    expect(elements(tree as Node).some(({ props }) => props.id === "whatsapp-button-script")).toBe(true);
  });

  test("nothing while it is off, or without a number", () => {
    expect(WhatsAppButton({ common: common({ whatsapp: "971501111111" }) })).toBeNull();
    expect(WhatsAppButton({ common: common({ whatsappButton: true }) })).toBeNull();
    expect(WhatsAppButton({})).toBeNull();
  });
});
