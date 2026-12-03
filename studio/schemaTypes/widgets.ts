import {defineArrayMember, defineField, defineType, type FieldDefinition, type Rule} from 'sanity'
import type {Field, Fields, Widget} from '../../web/src/content/defineWidget'
import widgets from '../../web/src/content/widgets'

// One schema per widget defined in web/src/content/widgets.

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/** "HelloBanner", "accentColor" → "Hello banner", "Accent color" */
export const titleOf = (name: string) => {
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const linkFields = [
  defineField({name: 'label', type: 'string', validation: (rule) => rule.required()}),
  defineField({
    name: 'href',
    title: 'Link',
    type: 'string',
    description: 'A page ("/about"), a section ("#features") or a full URL.',
    validation: (rule) =>
      rule
        .required()
        .custom((href) =>
          !href || /^(\/|#|https?:\/\/|mailto:|tel:)/.test(href)
            ? true
            : 'Start with "/", "#", "https://", "mailto:" or "tel:"',
        ),
  }),
]

const firstOf = (fields: Fields, ...types: Field['type'][]) =>
  Object.entries(fields).find(([, field]) => types.includes(field.type))?.[0]

const typeOf = (field: Field) => {
  switch (field.type) {
    case 'string':
    case 'text':
    case 'number':
    case 'boolean':
    case 'image':
      return {type: field.type}
    case 'strings':
      return {type: 'array', of: [defineArrayMember({type: 'string'})]}
    case 'color':
      return {type: 'string', placeholder: '#818cf8'}
    case 'link':
      return {type: 'object', fields: linkFields}
    case 'list': {
      const title = firstOf(field.of, 'string', 'text')
      const media = firstOf(field.of, 'image')
      return {
        type: 'array',
        of: [
          defineArrayMember({
            type: 'object',
            name: 'item',
            fields: toFields(field.of),
            preview: {select: {...(title && {title}), ...(media && {media})}},
          }),
        ],
      }
    }
  }
}

const validationOf = (field: Field) => (rule: Rule) => {
  let result = rule
  if (field.required) {
    result = result.required()
    if (field.type === 'list' || field.type === 'strings') result = result.min(1)
    // Sanity counts an image field without a file as filled in.
    if (field.type === 'image') result = result.assetRequired()
  }
  if (field.type === 'color') {
    result = result.custom((value) =>
      !value || HEX_COLOR.test(String(value)) ? true : 'Use a hex colour such as #818cf8',
    )
  }
  return result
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
