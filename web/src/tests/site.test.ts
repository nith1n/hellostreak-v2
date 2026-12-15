import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { DEFAULT_LOCALE, LOCALES } from "../content/locales";
import { localize } from "../content/localize";
import { site, siteDefinition, type SiteData } from "../content/site";
import { integrations } from "../integrations/config";
import { findLocation, phoneOf, siteProblems } from "../lib/site";
import ListPageLayout from "../layouts/ListPageLayout";
import { siteCommon, siteUrl } from "../lib/siteCommon";
import { businessJsonLd, scriptJson } from "../lib/structuredData";
import PageHead from "../widgets/PageHead";

const inCode = localize(siteDefinition.fields, site, DEFAULT_LOCALE) as SiteData;

const twoLocations: SiteData = {
  name: "Acme",
  phone: "+971 4 111 1111",
  locations: [
    { id: "a", key: "dubai", name: "Dubai", address: "1 Street", lat: 25.2, lng: 55.3 },
    { id: "b", key: "abu-dhabi", name: "Abu Dhabi", address: "2 Street", lat: 24.5, lng: 54.4, phone: "+971 2 222 2222" },
  ],
};

let warn: ReturnType<typeof spyOn<Console, "warn">>;
beforeEach(() => {
  warn = spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe("the site settings in code", () => {
  test("have no problems", () => {
    expect(siteProblems(inCode)).toEqual([]);
  });

  test("reach every page in its locale, with the address translated", () => {
    for (const locale of LOCALES) {
      const { site: data } = siteCommon(undefined, locale);
      expect(data.locations?.[0]?.address).toBe((site.locations?.[0]?.address as Record<string, string>)[locale]!);
      expect(data.locations?.[0]?.lat).toBe(site.locations?.[0]?.lat as number);
    }
  });
});

describe("findLocation", () => {
  test("finds a location by its key", () => {
    expect(findLocation(twoLocations, "abu-dhabi")?.name).toBe("Abu Dhabi");
    expect(findLocation(twoLocations, " abu-dhabi ")?.name).toBe("Abu Dhabi");
  });

  test("gives the first location for an empty key", () => {
    expect(findLocation(twoLocations)?.key).toBe("dubai");
    expect(findLocation(twoLocations, "")?.key).toBe("dubai");
  });

  test("warns about a key no location has, naming the keys there are", () => {
    expect(findLocation(twoLocations, "dubay")).toBeUndefined();
    expect(warn).toHaveBeenCalledWith('[site] No location has the key "dubay". Keys in Site settings: "dubai", "abu-dhabi"');
  });

  test("gives nothing without site settings", () => {
    expect(findLocation(undefined)).toBeUndefined();
    expect(findLocation({}, "dubai")).toBeUndefined();
  });
});

test("a location's phone replaces the site's", () => {
  expect(phoneOf(twoLocations, twoLocations.locations?.[0])).toBe("+971 4 111 1111");
  expect(phoneOf(twoLocations, twoLocations.locations?.[1])).toBe("+971 2 222 2222");
});

describe("siteProblems", () => {
  test("finds duplicate and badly written keys", () => {
    const locations = twoLocations.locations!;
    expect(siteProblems({ locations: [locations[0]!, { ...locations[1]!, key: "dubai" }] })).toEqual([
      'Location "dubai": two locations have this key',
    ]);
    expect(siteProblems({ locations: [{ ...locations[0]!, key: "Dubai Office" }] })).toEqual([
      'Location "Dubai Office": a key is lower case letters, digits and dashes',
    ]);
  });

  test("finds coordinates out of range", () => {
    expect(siteProblems({ locations: [{ ...twoLocations.locations![0]!, lat: 255 }] })).toEqual([
      'Location "dubai": its latitude or longitude is out of range',
    ]);
  });
});

describe("integrations", () => {
  const ENV = ["GOOGLE_MAPS_API_KEY", "TURNSTILE_SITE_KEY", "FORM_PROVIDER", "FORM_KEY", "FORM_ENDPOINT", "COOKIE_CONSENT"] as const;
  const saved = ENV.map((name) => process.env[name]);
  beforeEach(() => ENV.forEach((name) => delete process.env[name]));
  afterEach(() =>
    ENV.forEach((name, i) => {
      if (saved[i] === undefined) delete process.env[name];
      else process.env[name] = saved[i];
    }),
  );

  test("none are set up without env values", () => {
    expect(integrations()).toEqual({ consent: { banner: true }, maps: {}, captcha: {}, forms: undefined });
  });

  test("read their keys, trimmed; an empty value is none", () => {
    process.env.GOOGLE_MAPS_API_KEY = " maps-key ";
    process.env.TURNSTILE_SITE_KEY = "  ";
    expect(integrations()).toEqual({
      consent: { banner: true },
      maps: { googleKey: "maps-key" },
      captcha: {},
      forms: undefined,
    });
  });

  test("a form provider with what it needs", () => {
    process.env.FORM_PROVIDER = "web3forms";
    process.env.FORM_KEY = "access-key";
    expect(integrations().forms).toEqual({ provider: "web3forms", key: "access-key" });
    process.env.FORM_PROVIDER = "endpoint";
    process.env.FORM_ENDPOINT = "https://forms.example.com/contact";
    expect(integrations().forms?.endpoint).toBe("https://forms.example.com/contact");
    process.env.FORM_PROVIDER = "none";
    expect(integrations().forms).toBeUndefined();
  });

  test("a form provider set up halfway, or unknown, is an error", () => {
    process.env.FORM_PROVIDER = "formspree";
    expect(() => integrations()).toThrow("FORM_PROVIDER=formspree needs FORM_KEY");
    process.env.FORM_PROVIDER = "mailchimp";
    expect(() => integrations()).toThrow('FORM_PROVIDER="mailchimp" is not one of: web3forms, formspree, endpoint, none');
    process.env.FORM_PROVIDER = "endpoint";
    process.env.FORM_ENDPOINT = "http://forms.example.com";
    expect(() => integrations()).toThrow("FORM_ENDPOINT must be an https:// URL");
  });

  test("the cookie banner is on unless COOKIE_CONSENT is off", () => {
    process.env.COOKIE_CONSENT = "off";
    expect(integrations().consent.banner).toBe(false);
    process.env.COOKIE_CONSENT = "on";
    expect(integrations().consent.banner).toBe(true);
    process.env.COOKIE_CONSENT = "yes";
    expect(() => integrations()).toThrow('COOKIE_CONSENT must be on or off, not "yes"');
  });

  test("reach every page", () => {
    process.env.GOOGLE_MAPS_API_KEY = "maps-key";
    expect(siteCommon().integrations.maps.googleKey).toBe("maps-key");
  });
});

describe("structured data", () => {
  test("none without a business name", () => {
    expect(businessJsonLd(undefined)).toBeUndefined();
    expect(businessJsonLd({ locations: twoLocations.locations })).toBeUndefined();
  });

  test("the organization and each location, with absolute URLs only with SITE_URL", () => {
    const data = businessJsonLd(
      { ...twoLocations, socials: [{ id: "x", network: "x", url: "https://x.com/acme" }, { id: "y", network: "y", url: "#" }] },
      "https://acme.example",
    ) as { "@graph": Record<string, unknown>[] };
    const [organization, dubai, abuDhabi] = data["@graph"];
    expect(organization).toEqual({
      "@type": "Organization",
      "@id": "https://acme.example/#organization",
      name: "Acme",
      url: "https://acme.example",
      telephone: "+971 4 111 1111",
      sameAs: ["https://x.com/acme"],
    });
    expect(dubai).toMatchObject({
      "@type": "LocalBusiness",
      name: "Acme – Dubai",
      address: "1 Street",
      geo: { latitude: 25.2, longitude: 55.3 },
      telephone: "+971 4 111 1111",
      parentOrganization: { "@id": "https://acme.example/#organization" },
    });
    expect(abuDhabi?.telephone).toBe("+971 2 222 2222");
    expect(businessJsonLd(twoLocations)).not.toHaveProperty(["@graph", 0, "url"]);
  });

  test("can't close its script element", () => {
    expect(scriptJson({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });

  // The layout's JSON-LD element, if it has one: in the layout's head, not in PageHead, where
  // Streak would take the <script> out.
  type Element = { type?: unknown; props: { type?: string; children?: unknown; dangerouslySetInnerHTML?: { __html: string } } };
  const jsonLdOf = async (props: Parameters<typeof ListPageLayout>[0]) => {
    const head = ([(await ListPageLayout(props)).props.children].flat() as Element[]).find(({ type }) => type === "head");
    return ([head?.props.children].flat(2) as (Element | false | undefined)[]).find(
      (child): child is Element => !!child && child.type === "script" && child.props.type === "application/ld+json",
    );
  };

  test("the layout puts it in the page's head, in the page's locale", async () => {
    const script = await jsonLdOf({ locale: "ar-ae" });
    expect(script?.props.dangerouslySetInnerHTML?.__html).toContain("مكتب دبي");
    expect(JSON.parse(script?.props.dangerouslySetInnerHTML?.__html ?? "{}")).toEqual(
      JSON.parse(scriptJson(businessJsonLd(siteCommon(undefined, "ar-ae").site, siteUrl())!)),
    );
  });

  test("PageHead has none: Streak would take it out", () => {
    const children = [PageHead({ common: siteCommon() }).props.children].flat(2) as (Element | false)[];
    expect(children.some((child) => child && child.type === "script")).toBe(false);
  });
});
