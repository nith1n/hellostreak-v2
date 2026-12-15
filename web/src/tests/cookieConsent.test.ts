import { describe, expect, test } from "bun:test";
import {
  CONSENT_CATEGORIES,
  CONSENT_VERSION,
  consentModeScript,
  consentValue,
  googleConsent,
  parseConsent,
} from "../integrations/consent";
import { siteCommon } from "../lib/siteCommon";
import CookieConsent from "../widgets/CookieConsent";
import HelloFooter from "../widgets/HelloFooter";
import ListPageLayout from "../layouts/ListPageLayout";

// The elements of a widget's tree, without a DOM.
type Node = { type?: unknown; props?: Record<string, unknown> } | string | number | boolean | null | undefined | Node[];
const elements = (node: Node): { type?: unknown; props: Record<string, unknown> }[] => {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object") return [];
  return [{ type: node.type, props: node.props ?? {} }, ...elements(node.props?.children as Node)];
};
const texts = (node: Node): string[] => {
  if (Array.isArray(node)) return node.flatMap(texts);
  if (typeof node === "string") return [node];
  if (!node || typeof node !== "object") return [];
  return texts(node.props?.children as Node);
};

const common = (banner: boolean, privacyPolicy?: string) => {
  const base = siteCommon(undefined, "en-ae");
  return { ...base, site: { ...base.site, privacyPolicy }, integrations: { ...base.integrations, consent: { banner } } };
};

describe("consent cookie", () => {
  test("is the version, then the allowed categories in a fixed order", () => {
    expect(consentValue(["marketing", "embeds"])).toBe(`${CONSENT_VERSION}.embeds.marketing`);
    expect(consentValue([])).toBe(String(CONSENT_VERSION));
    expect(consentValue(["unknown"])).toBe(String(CONSENT_VERSION));
  });

  test("reads back what it was given; no cookie, or an older version, is no choice", () => {
    expect(parseConsent(consentValue(["analytics"]))).toEqual(["analytics"]);
    expect(parseConsent(consentValue([]))).toEqual([]);
    expect(parseConsent(consentValue([...CONSENT_CATEGORIES]))).toEqual([...CONSENT_CATEGORIES]);
    expect(parseConsent(null)).toBeUndefined();
    expect(parseConsent("")).toBeUndefined();
    expect(parseConsent(`${CONSENT_VERSION - 1}.embeds`)).toBeUndefined();
  });

  test("grants Google's consent types for analytics and marketing only", () => {
    expect(googleConsent(["analytics"])).toEqual({
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    expect(Object.values(googleConsent(["marketing"])).filter((value) => value === "granted")).toHaveLength(3);
  });
});

describe("Consent Mode script", () => {
  // Runs the head script against a cookie, and returns what it sent to Google's dataLayer.
  const run = (cookie: string) => {
    const window = {} as { dataLayer?: IArguments[] };
    new Function("window", "document", consentModeScript())(window, { cookie });
    return (window.dataLayer ?? []).map((args) => [...args]);
  };

  test("denies everything by default", () => {
    const [first, ...rest] = run("");
    expect(first).toEqual([
      "consent",
      "default",
      {
        wait_for_update: 500,
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      },
    ]);
    expect(rest).toEqual([]);
  });

  test("then grants what the visitor allowed on an earlier visit", () => {
    expect(run(`theme=dark; consent=${consentValue(["analytics", "embeds"])}`)[1]).toEqual([
      "consent",
      "update",
      { analytics_storage: "granted" },
    ]);
    expect(run(`consent=${CONSENT_VERSION - 1}.analytics`)).toHaveLength(1);
  });
});

describe("CookieConsent", () => {
  test("is in the page hidden, for its Script to show, with a switch for each category", () => {
    const tree = CookieConsent({ common: common(true) }) as Node;
    const section = elements(tree).find(({ props }) => props.id === "cookie-consent");
    expect(section?.props.hidden).toBe(true);
    expect(section?.props["aria-label"]).toBe("Cookie consent");
    const boxes = elements(tree).filter(({ type }) => type === "input").map(({ props }) => props.id);
    expect(boxes).toEqual(["consent-necessary", ...CONSENT_CATEGORIES.map((category) => `consent-${category}`)]);
    expect(texts(tree)).toEqual(expect.arrayContaining(["Accept all", "Reject all", "Choose", "Save choices"]));
    const script = elements(tree).find(({ props }) => props.id === "cookie-consent-script");
    expect(script?.props.options).toMatchObject({ cookie: "consent", version: CONSENT_VERSION, categories: [...CONSENT_CATEGORIES] });
  });

  test("links the privacy policy when Site settings have one", () => {
    expect(elements(CookieConsent({ common: common(true) }) as Node).some(({ type }) => type === "a")).toBe(false);
    const link = elements(CookieConsent({ common: common(true, "/privacy") }) as Node).find(({ type }) => type === "a");
    expect(link?.props.href).toBe("/privacy");
  });

  test("is not there with COOKIE_CONSENT off", () => {
    expect(CookieConsent({ common: common(false) })).toBeNull();
  });
});

describe("the footer and layout with the cookie banner", () => {
  const settingsButton = (banner: boolean) =>
    elements(HelloFooter({ common: common(banner) }) as Node).find(({ props }) => props["data-cookie-settings"]);

  test("the footer has a Cookie settings link while the banner is on", () => {
    expect(texts(settingsButton(true) as Node)).toEqual(["Cookie settings"]);
    expect(settingsButton(false)).toBeUndefined();
  });

  test("the footer links the privacy policy", () => {
    const link = elements(HelloFooter({ common: common(false, "/privacy") }) as Node).find(({ type }) => type === "a");
    expect(link?.props.href).toBe("/privacy");
  });

  test("the layout's head sets Consent Mode defaults while the banner is on", async () => {
    const saved = process.env.COOKIE_CONSENT;
    const script = async () =>
      elements((await ListPageLayout({})) as Node).find(({ type, props }) => type === "script" && !props.type);
    try {
      delete process.env.COOKIE_CONSENT;
      expect((await script())?.props.dangerouslySetInnerHTML).toEqual({ __html: consentModeScript() });
      process.env.COOKIE_CONSENT = "off";
      expect(await script()).toBeUndefined();
    } finally {
      if (saved === undefined) delete process.env.COOKIE_CONSENT;
      else process.env.COOKIE_CONSENT = saved;
    }
  });
});
