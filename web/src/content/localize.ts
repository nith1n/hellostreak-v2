// Content in code (and from the CMS) as one locale sees it: each translated field's value for that
// locale. A CMS's schema is built from this file too, so no CMS, React or streak-forge imports here.
import type { Field, Fields } from "./defineWidget";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./locales";

type Raw = Record<string, unknown>;

/** A plain object: not null and not an array. */
export const isObject = (value: unknown): value is Raw => !!value && typeof value === "object" && !Array.isArray(value);

/** A value per locale: an object whose keys are all locales ({ "en-ae": …, "ar-ae": … }). */
export const isPerLocale = (value: unknown): value is Partial<Record<Locale, unknown>> =>
  isObject(value) && Object.keys(value).length > 0 && Object.keys(value).every(isLocale);

/**
 * A value in a locale: its entry for the locale if it has one per locale, else the value itself.
 * An image or video the locale has none of is the default locale's.
 */
const pick = (field: Field, value: unknown, locale: Locale): unknown => {
  if (!isPerLocale(value)) return value;
  const own = value[locale];
  const usesDefault = own === undefined && (field.type === "image" || field.type === "video");
  return usesDefault ? value[DEFAULT_LOCALE] : own;
};

const valueIn = (field: Field, value: unknown, locale: Locale): unknown => {
  const picked = pick(field, value, locale);
  if (picked === undefined || picked === null) return undefined;
  if (field.type === "list" && Array.isArray(picked)) {
    return picked.map((item: Raw) => ({ id: item.id, ...localize(field.of, item, locale) }));
  }
  if (field.type === "link" && isObject(picked)) {
    const label = pick({ type: "string" }, picked.label, locale);
    return label === undefined ? undefined : { ...picked, label };
  }
  return picked;
};

/** A set of fields' values in a locale; a field with no value there is left out. */
export const localize = (fields: Fields, content: object, locale: Locale): Raw =>
  Object.fromEntries(
    Object.entries(fields)
      .map(([name, field]) => [name, valueIn(field, (content as Raw)[name], locale)] as const)
      .filter(([, value]) => value !== undefined),
  );
