import {defineField, defineType, type FieldDefinition, type Rule} from 'sanity'
import {isLocalized, type Field, type Fields, type Widget} from '../../web/src/content/defineWidget'
import widgets from '../../web/src/content/widgets'
import {fieldTypes, firstOf} from './fieldTypes'
import {perLocaleField} from './localeFields'

// One schema per widget defined in web/src/content/widgets. What each field type is in the CMS is
// in fieldTypes.ts; nothing here changes when a type is added. A translated field gets an input per
// locale (localeFields.ts).

/** "HelloBanner", "accentColor" → "Hello banner", "Accent color" */
export const titleOf = (name: string) => {
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const typeOf = (field: Field) => {
  const {field: sanityField} = fieldTypes[field.type] as (typeof fieldTypes)['list']
  return typeof sanityField === 'function' ? sanityField(field as never, toFields) : sanityField
}

const validationOf = (field: Field) => (rule: Rule) => {
  const {required, validate} = fieldTypes[field.type]
  let result = rule
  if (field.required) {
    result = result.required()
    if (required) result = required(result)
  }
  return validate ? validate(result) : result
}

// The checks a translated field's inputs get: not required (that depends on the locales ticked).
const checksOf = (field: Field) => (rule: Rule) => {
  const {validate} = fieldTypes[field.type]
  return validate ? validate(rule) : rule
}

export const toFields = (fields: Fields): FieldDefinition[] =>
  Object.entries(fields).map(([name, field]) =>
    isLocalized(field)
      ? perLocaleField({
          name,
          title: titleOf(name),
          description: field.description,
          inner: {...typeOf({...field, localized: false} as Field), validation: checksOf(field)},
          required: field.required,
          fallsBack: field.type === 'image' || field.type === 'video',
        })
      : defineField({
          name,
          title: titleOf(name),
          description: field.description,
          ...typeOf(field),
          validation: validationOf(field),
        } as FieldDefinition),
  )

// How a widget shows in a list: its first text as the title, the widget's name under it.
const previewOf = (name: string, fields: Fields) => {
  const title = firstOf(fields, 'string', 'text')
  const media = firstOf(fields, 'image')
  return {
    select: {...(title && {title}), ...(media && {media})},
    prepare: ({title, media}: Record<'title' | 'media', any>) => ({
      title: title || titleOf(name),
      subtitle: titleOf(name),
      media,
    }),
  }
}

export const widgetTypes = Object.values<Widget>(widgets).map(({name, fields}) =>
  defineType({
    name,
    title: titleOf(name),
    type: 'object',
    fields: toFields(fields),
    preview: previewOf(name, fields),
  }),
)
