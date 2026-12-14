import {defineArrayMember, defineField, defineType} from 'sanity'
import pages from '../../web/src/content/pages'
import widgets from '../../web/src/content/widgets'
import {localesField} from './localeFields'
import {titleOf} from './widgets'

// Widgets every page has once, outside the list: the page head goes in <head>.
const FIXED = [widgets.pageHead.name]

const listed = Object.values(widgets).filter(({name}) => !FIXED.includes(name))

/** The widgets editors add, remove and drag into order. Every page has one. */
export const widgetList = defineField({
  name: 'widgets',
  title: 'Widgets',
  type: 'array',
  of: listed.map(({name}) => defineArrayMember({type: name})),
})

/** The pages with content in code (web/src/content/pages/index.ts), each one document: "home" → Home. */
export const codePages = Object.keys(pages).map((name) => ({type: name, title: titleOf(name)}))

// A page in code: the locales it is built in, its page head, then its widgets.
export const codePageTypes = codePages.map(({type, title}) =>
  defineType({
    name: type,
    title,
    type: 'document',
    fields: [
      localesField,
      defineField({
        name: 'pageHead',
        title: 'Page head',
        type: widgets.pageHead.name,
        options: {collapsible: true, collapsed: false},
        validation: (rule) => rule.required(),
      }),
      widgetList,
    ],
    preview: {prepare: () => ({title})},
  }),
)
