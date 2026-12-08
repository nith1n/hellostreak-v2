// Documents built from their content in code: pages (web/src/content/pages/index.ts), the header and the footer.
import type {Field, Fields} from '../../web/src/content/defineWidget'
import {listPage, widgetNamed, type PageContent} from '../../web/src/content/definePage'
import widgets from '../../web/src/content/widgets'

type Raw = Record<string, unknown>

/** An image field's value, from the image's URL in code. */
export type ImageOf = (url: string) => Raw

const toValue = (field: Field, value: unknown, imageOf: ImageOf): unknown => {
  if (value === undefined || value === null) return undefined
  switch (field.type) {
    case 'image':
      return imageOf(String(value))
    case 'list':
      return (value as Raw[]).map(({id, ...item}) => ({
        _type: 'item',
        _key: String(id),
        ...toFields(field.of, item, imageOf),
      }))
    default:
      return value
  }
}

const toFields = (fields: Fields, data: Raw, imageOf: ImageOf): Raw =>
  Object.fromEntries(
    Object.entries(fields)
      .map(([name, field]) => [name, toValue(field, data[name], imageOf)] as const)
      .filter(([, value]) => value !== undefined),
  )

/** A page's document; widget ids in code become the list items' keys. */
export const buildPage = (name: string, content: PageContent, imageOf: ImageOf) => {
  const page = listPage(content)
  return {
    _id: name,
    _type: name,
    pageHead: {_type: widgets.pageHead.name, ...toFields(widgets.pageHead.fields, page.head as Raw, imageOf)},
    widgets: page.widgets.map(({id, type, data}) => {
      const widgetName = type.charAt(0).toLowerCase() + type.slice(1)
      const widget = widgetNamed(widgetName)
      if (!widget) throw new Error(`No widget definition for "${type}"`)
      return {_type: widgetName, _key: id, ...toFields(widget.fields, data as Raw, imageOf)}
    }),
  }
}

/** A document whose fields are its content, such as the header. */
export const buildFieldsDocument = (name: string, fields: Fields, data: object, imageOf: ImageOf) => ({
  _id: name,
  _type: name,
  ...toFields(fields, data as Raw, imageOf),
})

/** Every image URL a document has in code, to upload before building it. */
export const imageUrls = (build: (imageOf: ImageOf) => unknown): string[] => {
  const urls = new Set<string>()
  build((url) => (urls.add(url), {}))
  return [...urls]
}
