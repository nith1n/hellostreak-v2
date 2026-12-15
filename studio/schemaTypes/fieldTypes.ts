import {defineArrayMember, defineField, type FieldDefinition, type Rule} from 'sanity'
import {isLocalized, type Field, type Fields} from '../../web/src/content/defineWidget'
import {DEFAULT_KEY, perLocaleField} from './localeFields'

// What each field type (web/src/content/defineWidget.ts) is in the CMS. To add a type, add an
// entry here: TypeScript fails until every type has one.

type ListField = Extract<Field, {type: 'list'}>

interface FieldType<F extends Field = Field> {
  /** The Sanity field, or a function of the field for types built from it (list, link). */
  field: object | ((field: F, toFields: (fields: Fields) => FieldDefinition[]) => object)
  /** Checks added when the field is required, after rule.required(). */
  required?: (rule: Rule) => Rule
  /** Checks the value always gets. */
  validate?: (rule: Rule) => Rule
}

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

const HREF_DESCRIPTION = 'A page ("/contact"), a section ("#features") or a full URL.'

// Where a link can go.
const hrefProblem = (href: unknown) =>
  !href || /^(\/|#|https?:\/\/|mailto:|tel:)/.test(String(href))
    ? true
    : 'Start with "/", "#", "https://", "mailto:" or "tel:"'

const hrefField = defineField({
  name: 'href',
  title: 'Link',
  type: 'string',
  description: HREF_DESCRIPTION,
  validation: (rule) => rule.required().custom(hrefProblem),
})

const linkFields = [
  defineField({name: 'label', type: 'string', validation: (rule) => rule.required()}),
  hrefField,
]

// A link's label differs per locale, its href doesn't.
const translatedLabelLinkFields = [
  perLocaleField({name: 'label', title: 'Label', inner: {type: 'string'}, required: true}),
  hrefField,
]

// Next to an image upload: what it shows, for screen readers.
const imageFields = [
  defineField({
    name: 'alt',
    title: 'Alt text',
    type: 'string',
    description:
      'Describes the image to screen readers. Leave it empty if the image is only decoration.',
  }),
]

// Next to a video upload: the image shown before it plays, and what it shows.
const videoFields = [
  defineField({name: 'poster', type: 'image', description: 'Shown before the video plays.'}),
  defineField({
    name: 'title',
    type: 'string',
    description: 'Describes the video to screen readers.',
  }),
]

/**
 * Where a preview reads the first field of one of these types: its name, or for a translated
 * field its default locale's value.
 */
export const firstOf = (fields: Fields, ...types: Field['type'][]) => {
  const [name, field] = Object.entries(fields).find(([, field]) => types.includes(field.type)) ?? []
  return name && field && (isLocalized(field) ? `${name}.${DEFAULT_KEY}` : name)
}

export const fieldTypes: {
  [T in Field['type']]: FieldType<T extends 'list' ? ListField : Field>
} = {
  string: {field: {type: 'string'}},
  text: {field: {type: 'text'}},
  number: {field: {type: 'number'}},
  boolean: {field: {type: 'boolean'}},
  strings: {
    field: {type: 'array', of: [defineArrayMember({type: 'string'})]},
    required: (rule) => rule.min(1),
  },
  color: {
    field: {type: 'string', placeholder: '#818cf8'},
    validate: (rule) =>
      rule.custom((value) =>
        !value || HEX_COLOR.test(String(value)) ? true : 'Use a hex colour such as #818cf8',
      ),
  },
  // Sanity counts an image or video field without a file as filled in, so required ones check the file.
  image: {field: {type: 'image', fields: imageFields}, required: (rule) => rule.assetRequired()},
  video: {
    field: {type: 'file', options: {accept: 'video/*'}, fields: videoFields},
    required: (rule) => rule.assetRequired(),
  },
  date: {field: {type: 'date'}},
  // A whole link per locale (localized: true) is translated around it, so it is a plain link here.
  link: {
    field: (field) => ({
      type: 'object',
      fields: field.localized === undefined ? translatedLabelLinkFields : linkFields,
    }),
  },
  url: {
    field: {type: 'string', placeholder: '/contact'},
    validate: (rule) => rule.custom(hrefProblem),
  },
  // A list of items, each shown by its first text and image.
  list: {
    field: (field, toFields) => {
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
    },
    required: (rule) => rule.min(1),
  },
}
