// Structured data (schema.org JSON-LD) from the site settings, so search engines can show the
// business's name, address, hours and contacts. PageHead puts it in every page's <head>.
import { DAYS, type Day, type SiteData } from "../content/site";
import { phoneOf } from "./site";

const DAY_NAMES: Record<Day, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

const isDay = (day: string): day is Day => (DAYS as readonly string[]).includes(day);

/**
 * The organization and each of its locations as JSON-LD, in the page's locale; undefined without a
 * business name. URLs are absolute, so the site's own address is only there with SITE_URL.
 */
export const businessJsonLd = (site: SiteData | undefined, siteUrl?: string): object | undefined => {
  if (!site?.name) return undefined;
  const organizationId = `${siteUrl ?? ""}/#organization`;
  const socials = (site.socials ?? []).map(({ url }) => url).filter((url) => /^https?:\/\//.test(url));
  const organization = {
    "@type": "Organization",
    "@id": organizationId,
    name: site.name,
    ...(siteUrl && { url: siteUrl }),
    ...(site.email && { email: site.email }),
    ...(site.phone && { telephone: site.phone }),
    ...(socials.length > 0 && { sameAs: socials }),
  };
  const locations = (site.locations ?? []).map((location) => {
    const phone = phoneOf(site, location);
    const hours = (location.hours ?? []).map(({ days, opens, closes }) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: (days ?? []).filter(isDay).map((day) => DAY_NAMES[day]),
      opens,
      closes,
    }));
    return {
      "@type": "LocalBusiness",
      "@id": `${siteUrl ?? ""}/#${location.key}`,
      name: `${site.name} – ${location.name}`,
      parentOrganization: { "@id": organizationId },
      address: location.address,
      geo: { "@type": "GeoCoordinates", latitude: location.lat, longitude: location.lng },
      ...(siteUrl && { url: siteUrl }),
      ...(phone && { telephone: phone }),
      ...(hours.length > 0 && { openingHoursSpecification: hours }),
    };
  });
  return { "@context": "https://schema.org", "@graph": [organization, ...locations] };
};

/** JSON for inside a <script> element: "<" escaped so content can't close the element. */
export const scriptJson = (value: unknown): string => JSON.stringify(value).replace(/</g, "\\u003c");
