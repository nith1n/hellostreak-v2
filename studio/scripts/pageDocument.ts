// Documents built from their content in code: pages (web/src/content/pages/index.ts), the header and the footer.
// A translated field holds every locale ({en_ae: …, ar_ae: …}); a page holds the locales it is in.
import {
  isLocalized,
  type Field,
  type Fields,
  type Image,
  type Video,
} from '../../web/src/content/defineWidget'
import {listPage, localesOf, widgetNamed, type PageContent} from '../../web/src/content/definePage'
import {DEFAULT_LOCALE, LOCALES, localeKey, type Locale} from '../../web/src/content/locales'
import {isPerLocale} from '../../web/src/content/localize'
import widgets from '../../web/src/content/widgets'

type Raw = Record<string, unknown>

/** What Sanity uploads a file as: images as images, videos as files. */
export type AssetKind = 'image' | 'file'

/** An uploaded file's reference, from its URL in code. */
export type AssetOf = (url: string, kind: AssetKind) => Raw

/**
 * A translated value in each locale: its own per locale, or one value for every locale. One image
 * or video for every locale goes in the default locale only: the others use it.
 */
const byLocale = (field: Field, value: unknown): [Locale, unknown][] => {
  if (isPerLocale(value)) return Object.entries(value) as [Locale, unknown][]
  if (field.type === 'image' || field.type === 'video') return [[DEFAULT_LOCALE, value]]
  return LOCALES.map((locale) => [locale, value])
}

/** A translated value as Sanity stores it: {en_ae: …, ar_ae: …}. */
const toLocales = (field: Field, value: unknown, write: (value: unknown) => unknown) => {
  const entries = byLocale(field, value)
    .map(([locale, item]) => [localeKey(locale), write(item)] as const)
    .filter(([, item]) => item !== undefined)
  return entries.length ? Object.fromEntries(entries) : undefined
}

const toValue = (field: Field, value: unknown, assetOf: AssetOf): unknown => {
  if (value === undefined || value === null) return undefined
  if (isLocalized(field)) {
    const plain = {...field, localized: false} as Field
    return toLocales(field, value, (item) => toValue(plain, item, assetOf))
  }
  switch (field.type) {
    // Width and height come from the uploaded file, so they aren't stored.
    case 'image': {
      const {src, alt} = value as Image
      return {...assetOf(src, 'image'), ...(alt && {alt})}
    }
    case 'video': {
      const {src, poster, title} = value as Video
      return {
        ...assetOf(src, 'file'),
        ...(poster && {poster: assetOf(poster, 'image')}),
        ...(title && {title}),
      }
    }
    // Its label is translated unless the field says localized: false.
    case 'link': {
      const {label, href} = value as {label: unknown; href: string}
      if (field.localized === false) return {label, href}
      return {label: toLocales({type: 'string'}, label, (item) => item), href}
    }
    case 'list':
      return (value as Raw[]).map(({id, ...item}) => ({
        _type: 'item',
        _key: String(id),
        ...toFields(field.of, item, assetOf),
      }))
    default:
      return value
  }
}

const toFields = (fields: Fields, data: Raw, assetOf: AssetOf): Raw =>
  Object.fromEntries(
    Object.entries(fields)
      .map(([name, field]) => [name, toValue(field, data[name], assetOf)] as const)
      .filter(([, value]) => value !== undefined),
  )

/** A page's document; widget ids in code become the list items' keys. */
export const buildPage = (name: string, content: PageContent, assetOf: AssetOf) => {
  const page = listPage(content)
  return {
    _id: name,
    _type: name,
    locales: [...localesOf(content)],
    pageHead: {
      _type: widgets.pageHead.name,
      ...toFields(widgets.pageHead.fields, page.head as Raw, assetOf),
    },
    widgets: page.widgets.map(({id, type, data}) => {
      const widgetName = type.charAt(0).toLowerCase() + type.slice(1)
      const widget = widgetNamed(widgetName)
      if (!widget) throw new Error(`No widget definition for "${type}"`)
      return {_type: widgetName, _key: id, ...toFields(widget.fields, data as Raw, assetOf)}
    }),
  }
}

/** A document whose fields are its content, such as the header. */
export const buildFieldsDocument = (
  name: string,
  fields: Fields,
  data: object,
  assetOf: AssetOf,
) => ({
  _id: name,
  _type: name,
  ...toFields(fields, data as Raw, assetOf),
})

/** Every image and video a document has in code, to upload before building it. */
export const assetUrls = (
  build: (assetOf: AssetOf) => unknown,
): {url: string; kind: AssetKind}[] => {
  const found = new Map<string, {url: string; kind: AssetKind}>()
  build((url, kind) => (found.set(`${kind} ${url}`, {url, kind}), {}))
  return [...found.values()]
}

const isObject = (value: unknown): value is Raw =>
  !!value && typeof value === 'object' && !Array.isArray(value)

const LOCALE_KEYS = LOCALES.map(localeKey)

/** A translated value as stored: an object whose keys are all locales'. */
const isTranslated = (value: unknown): value is Raw =>
  isObject(value) &&
  Object.keys(value).length > 0 &&
  Object.keys(value).every((key) => LOCALE_KEYS.includes(key))

const mergeValue = (existing: unknown, code: unknown, key: string): unknown => {
  // A translated value: only this locale's changes.
  if (isTranslated(code)) {
    const others = isObject(existing) ? existing : {}
    return key in code ? {...others, [key]: code[key]} : existing
  }
  // A list (widgets, list items): items in both take this locale's values; others stay as they are.
  if (Array.isArray(code) && Array.isArray(existing)) {
    const fromCode = new Map(code.filter(isObject).map((item) => [item._key, item]))
    return existing.map((item) =>
      isObject(item) && fromCode.has(item._key)
        ? mergeValue(item, fromCode.get(item._key), key)
        : item,
    )
  }
  if (isObject(code) && isObject(existing)) {
    return {
      ...existing,
      ...Object.fromEntries(
        Object.entries(code).flatMap(([name, value]) => {
          const merged = mergeValue(existing[name], value, key)
          return merged === undefined ? [] : [[name, merged]]
        }),
      ),
    }
  }
  // A value that isn't translated (a colour, an image shared by every locale…) stays as it is.
  return existing
}

/**
 * A document in Sanity with one locale's values from its document in code: the other locales, the
 * widget list, items code doesn't have and values that aren't translated stay as they are. The
 * locale is added to the document's locales if it has them.
 */
export const mergeLocale = <D extends Raw>(existing: D, fromCode: Raw, locale: Locale): D => {
  const merged = mergeValue(existing, fromCode, localeKey(locale)) as D
  const locales = existing.locales
  return Array.isArray(locales) && !locales.includes(locale)
    ? {...merged, locales: LOCALES.filter((l) => [...locales, locale].includes(l))}
    : merged
}
