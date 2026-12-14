import {defineField, type FieldDefinition, type Rule} from 'sanity'
import {DEFAULT_LOCALE, LOCALES, localeKey, localeName} from '../../web/src/content/locales'

// Translated fields (web/src/content/locales.ts and defineWidget.ts): one input per locale, side by
// side, stored as {en_ae: …, ar_ae: …}. A document's Locales field says which locales it is built in;
// a required field must be filled in those.

/** The default locale's name in a translated field, for previews. */
export const DEFAULT_KEY = localeKey(DEFAULT_LOCALE)

/** The locales a document is built in: its Locales field, or every locale (the header and footer have none). */
export const tickedLocales = (document: unknown): readonly string[] => {
  const locales = (document as {locales?: unknown} | undefined)?.locales
  return Array.isArray(locales) ? locales.map(String) : LOCALES
}

const isFilled = (value: unknown): boolean => {
  if (value === undefined || value === null || value === '') return false
  if (Array.isArray(value)) return value.length > 0
  if (typeof value !== 'object') return true
  // An image or video counts once it has a file.
  const {_type, asset} = value as {_type?: unknown; asset?: unknown}
  if (_type === 'image' || _type === 'file') return Boolean(asset)
  return Object.values(value).some(isFilled)
}

/**
 * The ticked locales a translated value has nothing in. With fallsBack (images, videos), a locale
 * with none uses the default locale's, so it counts as filled if the default locale is.
 */
export const missingLocales = (
  value: unknown,
  ticked: readonly string[],
  fallsBack = false,
): string[] => {
  const byKey = (value ?? {}) as Record<string, unknown>
  const defaultFilled = isFilled(byKey[DEFAULT_KEY])
  return ticked.filter(
    (locale) => !isFilled(byKey[localeKey(locale)]) && !(fallsBack && defaultFilled),
  )
}

/** A translated field: an input per locale, made from inner (its type and checks). */
export const perLocaleField = ({
  name,
  title,
  description,
  inner,
  required = false,
  fallsBack = false,
  fieldset,
}: {
  name: string
  title?: string
  description?: string
  inner: Record<string, unknown>
  required?: boolean
  fallsBack?: boolean
  fieldset?: string
}) =>
  defineField({
    name,
    title,
    description,
    fieldset,
    type: 'object',
    fields: LOCALES.map((locale) =>
      defineField({
        name: localeKey(locale),
        title: localeName(locale),
        ...inner,
      } as FieldDefinition),
    ),
    validation: (rule: Rule) =>
      rule.custom((value, context) => {
        if (!required) return true
        const missing = missingLocales(value, tickedLocales(context.document), fallsBack)
        return missing.length
          ? `Fill in ${missing.map((locale) => localeName(locale)).join(', ')}`
          : true
      }),
  } as FieldDefinition)

/** The locales a page is built in: unticking one leaves the page out of it at the next build. */
export const localesField = defineField({
  name: 'locales',
  title: 'Locales',
  type: 'array',
  description: 'The page is built in the ticked locales only.',
  of: [{type: 'string'}],
  options: {
    list: LOCALES.map((locale) => ({title: localeName(locale), value: locale})),
    layout: 'grid',
  },
  validation: (rule) => rule.required().min(1),
})
