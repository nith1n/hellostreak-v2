import {defineField, defineType, type FieldDefinition, type Rule} from 'sanity'
import type {Field, Fields, Widget} from '../../web/src/content/defineWidget'
import widgets from '../../web/src/content/widgets'
import {fieldTypes, firstOf} from './fieldTypes'

// One schema per widget defined in web/src/content/widgets. What each field type is in the CMS is
// in fieldTypes.ts; nothing here changes when a type is added.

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

export const toFields = (fields: Fields): FieldDefinition[] =>
  Object.entries(fields).map(([name, field]) =>
    defineField({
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
