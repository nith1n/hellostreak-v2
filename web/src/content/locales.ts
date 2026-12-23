// The site's locales. The default locale's pages have no prefix ("/contact"); every other locale's
// pages start with its code ("/ar-ae/contact"). With one locale the site has no prefixed URLs.
// A CMS's schema is built from this file too, so no CMS, React or streak-forge imports here.

/** Every locale, written in lowercase: a language ("en") or a language and region ("en-ae"). */
export const LOCALES = ["en-ae", "ar-ae"] as const;

export type Locale = (typeof LOCALES)[number];

/** Names for the language switcher that replace a locale's own name ("English"), if any: { "en-ae": "EN" }. */
export const LOCALE_LABELS: Partial<Record<Locale, string>> = {};

/** The locale of the URLs without a prefix. */
export const DEFAULT_LOCALE: Locale = "en-ae";

/** What a locale code looks like: "en", "en-ae". */
export const LOCALE_CODE = /^[a-z]{2,3}(-[a-z]{2})?$/;

/** Languages written right to left. */
const RTL_LANGUAGES = ["ar", "he", "fa", "ur"];

export const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

/** A page's URL in a locale: localePath("ar-ae", "/contact") → "/ar-ae/contact"; the default locale's has no prefix. */
export const localePath = (locale: Locale, url: string): string => {
  if (locale === DEFAULT_LOCALE) return url;
  return url === "/" ? `/${locale}` : `/${locale}${url}`;
};

/** The text direction of a locale's language. */
export const dirOf = (locale: string): "ltr" | "rtl" => (RTL_LANGUAGES.includes(locale.split("-")[0]) ? "rtl" : "ltr");

/** A locale as the HTML lang attribute writes it: "ar-ae" → "ar-AE". */
export const htmlLang = (locale: string): string => {
  const [language, region] = locale.split("-");
  return region ? `${language}-${region.toUpperCase()}` : language;
};

/** A locale as a name that fits where "-" can't go, such as a CMS field: "en-ae" → "en_ae". */
export const localeKey = (locale: string): string => locale.replace("-", "_");

/** The locale a localeKey stands for: "en_ae" → "en-ae"; undefined if it is none. */
export const localeOfKey = (key: string): Locale | undefined => LOCALES.find((locale) => localeKey(locale) === key);

/** A locale's name, in English unless another locale is given: "Arabic (United Arab Emirates)". */
export const localeName = (locale: string, inLocale = "en"): string => {
  const [language = "", region] = locale.split("-");
  const languageName = new Intl.DisplayNames([inLocale], { type: "language" }).of(language) ?? language;
  if (!region) return languageName;
  return `${languageName} (${new Intl.DisplayNames([inLocale], { type: "region" }).of(region.toUpperCase()) ?? region})`;
};

/**
 * A locale's name for visitors choosing it, in its own language: "English", "العربية". When
 * another of the locales has the same language, with its region: "English (United States)".
 * LOCALE_LABELS replaces it.
 */
export const localeLabel = (locale: string, locales: readonly string[] = LOCALES): string => {
  const own = (LOCALE_LABELS as Record<string, string | undefined>)[locale];
  if (own) return own;
  const language = locale.split("-")[0] ?? locale;
  const shared = locales.some((other) => other !== locale && other.split("-")[0] === language);
  const name = shared ? localeName(locale, locale) : localeName(language, locale);
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
};
