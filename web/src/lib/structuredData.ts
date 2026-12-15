// Structured data (schema.org JSON-LD) from the site settings, so search engines can show the
// business's name, address and contacts. The layout puts it in every page's <head>.
import type { SiteData } from "../content/site";
import { emailOf, phoneOf } from "./site";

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
    const email = emailOf(site, location);
    return {
      "@type": "LocalBusiness",
      "@id": `${siteUrl ?? ""}/#${location.key}`,
      name: `${site.name} – ${location.name}`,
      parentOrganization: { "@id": organizationId },
      address: location.address,
      geo: { "@type": "GeoCoordinates", latitude: location.lat, longitude: location.lng },
      ...(siteUrl && { url: siteUrl }),
      ...(phone && { telephone: phone }),
      ...(email && { email }),
    };
  });
  return { "@context": "https://schema.org", "@graph": [organization, ...locations] };
};

/** JSON for inside a <script> element: "<" escaped so content can't close the element. */
export const scriptJson = (value: unknown): string => JSON.stringify(value).replace(/</g, "\\u003c");
