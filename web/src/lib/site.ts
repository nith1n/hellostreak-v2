// Reading the site settings (src/content/site.ts, or the Site settings document in the CMS).
import type { Location, SiteData } from "../content/site";

/**
 * The location a widget names by its key; the first location for an empty key. A key that matches
 * no location is a typo: it warns, names the keys there are, and gives undefined.
 */
export const findLocation = (site: SiteData | undefined, key?: string): Location | undefined => {
  const locations = site?.locations ?? [];
  if (!key?.trim()) return locations[0];
  const found = locations.find((location) => location.key === key.trim());
  if (!found) {
    const keys = locations.map((location) => `"${location.key}"`).join(", ") || "none";
    console.warn(`[site] No location has the key "${key}". Keys in Site settings: ${keys}`);
  }
  return found;
};

/** A location's phone, else the site's. */
export const phoneOf = (site: SiteData | undefined, location?: Location): string | undefined =>
  location?.phone || site?.phone || undefined;

/** A location's WhatsApp number, else the site's. */
export const whatsappOf = (site: SiteData | undefined, location?: Location): string | undefined =>
  location?.whatsapp || site?.whatsapp || undefined;

/**
 * The WhatsApp button's number: its location's (whatsappLocation), else the site's, else the first
 * location's that has one. None when the button is off.
 */
export const whatsappButtonNumber = (site: SiteData | undefined): string | undefined => {
  if (!site?.whatsappButton) return undefined;
  if (site.whatsappLocation?.trim()) return whatsappOf(site, findLocation(site, site.whatsappLocation));
  return site.whatsapp || site.locations?.find((location) => location.whatsapp)?.whatsapp || undefined;
};

/** A location's email, else the site's. */
export const emailOf = (site: SiteData | undefined, location?: Location): string | undefined =>
  location?.email || site?.email || undefined;

/** What is wrong in the site settings, as messages; none when all is well. */
export const siteProblems = (site: SiteData | undefined): string[] => {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const location of site?.locations ?? []) {
    const at = `Location "${location.key}"`;
    if (seen.has(location.key)) problems.push(`${at}: two locations have this key`);
    seen.add(location.key);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(location.key)) problems.push(`${at}: a key is lower case letters, digits and dashes`);
    if (Math.abs(location.lat) > 90 || Math.abs(location.lng) > 180) problems.push(`${at}: its latitude or longitude is out of range`);
  }
  return problems;
};
