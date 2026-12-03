import {defineArrayMember, defineField, defineType} from 'sanity'
import widgets from '../../web/src/content/widgets'

// Widgets every page has once, outside the list: the page head goes in <head>.
const FIXED = [widgets.pageHead.name]

const listed = Object.values(widgets).filter(({name}) => !FIXED.includes(name))

/** The widgets editors add, remove and drag into order. Home and every page have one. */
export const widgetList = defineField({
  name: 'widgets',
  title: 'Widgets',
  type: 'array',
  of: listed.map(({name}) => defineArrayMember({type: name})),
})

// The home page: its page head, then its widgets.
export const home = defineType({
  name: 'home',
  title: 'Home',
  type: 'document',
  fields: [
    defineField({
      name: 'pageHead',
      title: 'Page head',
      type: widgets.pageHead.name,
      options: {collapsible: true, collapsed: false},
      validation: (rule) => rule.required(),
    }),
    widgetList,
  ],
  preview: {prepare: () => ({title: 'Home'})},
})
