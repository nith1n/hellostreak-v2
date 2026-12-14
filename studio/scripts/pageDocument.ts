// Documents built from their content in code: pages (web/src/content/pages/index.ts), the header and the footer.
// Until the schema has a field per locale, they hold the default locale's content.
import type {Field, Fields, Image, Video} from '../../web/src/content/defineWidget'
import {listPage, widgetNamed, type PageContent} from '../../web/src/content/definePage'
import {DEFAULT_LOCALE} from '../../web/src/content/locales'
import {localize} from '../../web/src/content/localize'
import widgets from '../../web/src/content/widgets'

type Raw = Record<string, unknown>

/** What Sanity uploads a file as: images as images, videos as files. */
export type AssetKind = 'image' | 'file'

/** An uploaded file's reference, from its URL in code. */
export type AssetOf = (url: string, kind: AssetKind) => Raw

const toValue = (field: Field, value: unknown, assetOf: AssetOf): unknown => {
  if (value === undefined || value === null) return undefined
  switch (field.type) {
    // Width and height come from the uploaded file, so they aren't stored.
    case 'image': {
      const {src, alt} = value as Image
      return {...assetOf(src, 'image'), ...(alt && {alt})}
    }
    case 'video': {
      const {src, poster, title} = value as Video
      return {...assetOf(src, 'file'), ...(poster && {poster: assetOf(poster, 'image')}), ...(title && {title})}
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
  const page = listPage(content, DEFAULT_LOCALE)
  return {
    _id: name,
    _type: name,
    pageHead: {_type: widgets.pageHead.name, ...toFields(widgets.pageHead.fields, page.head as Raw, assetOf)},
    widgets: page.widgets.map(({id, type, data}) => {
      const widgetName = type.charAt(0).toLowerCase() + type.slice(1)
      const widget = widgetNamed(widgetName)
      if (!widget) throw new Error(`No widget definition for "${type}"`)
      return {_type: widgetName, _key: id, ...toFields(widget.fields, data as Raw, assetOf)}
    }),
  }
}

/** A document whose fields are its content, such as the header. */
export const buildFieldsDocument = (name: string, fields: Fields, data: object, assetOf: AssetOf) => ({
  _id: name,
  _type: name,
  ...toFields(fields, localize(fields, data, DEFAULT_LOCALE), assetOf),
})

/** Every image and video a document has in code, to upload before building it. */
export const assetUrls = (build: (assetOf: AssetOf) => unknown): {url: string; kind: AssetKind}[] => {
  const found = new Map<string, {url: string; kind: AssetKind}>()
  build((url, kind) => (found.set(`${kind} ${url}`, {url, kind}), {}))
  return [...found.values()]
}
