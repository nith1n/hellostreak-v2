import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { DEFAULT_LOCALE, LOCALES } from "../content/locales";
import { localize } from "../content/localize";
import { site, siteDefinition, type SiteData } from "../content/site";
import { integrations } from "../integrations/config";
import { findLocation, phoneOf, siteProblems } from "../lib/site";
import { siteCommon } from "../lib/siteCommon";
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

  test("finds coordinates out of range, unknown days, bad times and an unknown time zone", () => {
    const problems = siteProblems({
      timeZone: "Dubai",
      locations: [
        {
          ...twoLocations.locations![0]!,
          lat: 255,
          hours: [{ id: "h", days: ["mon", "Monday"], opens: "9am", closes: "18:00" }],
        },
      ],
    });
    expect(problems).toEqual([
      'Location "dubai": its latitude or longitude is out of range',
      'Location "dubai": "Monday" isn\'t a day (mon, tue, wed, thu, fri, sat, sun)',
      'Location "dubai": hours are 24-hour times such as "09:00", not "9am"–"18:00"',
      'Time zone "Dubai" isn\'t one, such as "Asia/Dubai"',
    ]);
  });
});

describe("integrations", () => {
  const ENV = ["GOOGLE_MAPS_API_KEY", "TURNSTILE_SITE_KEY", "FORM_PROVIDER", "FORM_KEY", "FORM_ENDPOINT"] as const;
  const saved = ENV.map((name) => process.env[name]);
  beforeEach(() => ENV.forEach((name) => delete process.env[name]));
  afterEach(() =>
    ENV.forEach((name, i) => {
      if (saved[i] === undefined) delete process.env[name];
      else process.env[name] = saved[i];
    }),
  );

  test("none are set up without env values", () => {
    expect(integrations()).toEqual({ maps: {}, captcha: {}, forms: undefined });
  });

  test("read their keys, trimmed; an empty value is none", () => {
    process.env.GOOGLE_MAPS_API_KEY = " maps-key ";
    process.env.TURNSTILE_SITE_KEY = "  ";
    expect(integrations()).toEqual({ maps: { googleKey: "maps-key" }, captcha: {}, forms: undefined });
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

  test("opening hours use schema.org's day names", () => {
    const data = businessJsonLd(inCode) as { "@graph": { openingHoursSpecification?: unknown[] }[] };
    expect(data["@graph"][1]?.openingHoursSpecification?.[0]).toEqual({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "09:00",
      closes: "18:00",
    });
  });

  test("can't close its script element", () => {
    expect(scriptJson({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });

  // PageHead's JSON-LD element, if it has one.
  type Element = { type?: unknown; props: { type?: string; children?: unknown; dangerouslySetInnerHTML?: { __html: string } } };
  const jsonLdOf = (head: unknown) =>
    ([(head as Element).props.children].flat(2) as (Element | false | undefined)[]).find(
      (child): child is Element => !!child && child.type === "script" && child.props.type === "application/ld+json",
    );

  test("PageHead puts it in the page, in the page's locale", () => {
    const script = jsonLdOf(PageHead({ common: siteCommon(undefined, "ar-ae") }));
    expect(script?.props.dangerouslySetInnerHTML?.__html).toContain("مكتب دبي");
    expect(jsonLdOf(PageHead({ common: { ...siteCommon(), site: {} } }))).toBeUndefined();
  });
});
