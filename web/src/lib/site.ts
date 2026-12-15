// Reading the site settings (src/content/site.ts, or the Site settings document in the CMS).
import { DAYS, type Location, type SiteData } from "../content/site";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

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
    for (const hours of location.hours ?? []) {
      const unknown = (hours.days ?? []).filter((day) => !(DAYS as readonly string[]).includes(day));
      if (unknown.length) problems.push(`${at}: "${unknown.join('", "')}" isn't a day (${DAYS.join(", ")})`);
      if (!TIME.test(hours.opens) || !TIME.test(hours.closes)) {
        problems.push(`${at}: hours are 24-hour times such as "09:00", not "${hours.opens}"–"${hours.closes}"`);
      }
    }
  }
  if (site?.timeZone && !isTimeZone(site.timeZone)) problems.push(`Time zone "${site.timeZone}" isn't one, such as "Asia/Dubai"`);
  return problems;
};

const isTimeZone = (zone: string): boolean => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};
