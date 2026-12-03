import {defineField, defineType} from 'sanity'
import {CODE_PAGE_URLS} from '../../web/src/content/codePages'
import {widgetList} from './home'

// "pricing", "blog/first-post": lowercase words joined by hyphens, parts joined by slashes.
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/

// A page editors make: its metadata, its URL, then its widgets, like Home.
export const page = defineType({
  name: 'page',
  title: 'Page',
  type: 'document',
  fieldsets: [
    {
      name: 'metadata',
      title: 'Metadata',
      description: "Shown in the browser tab and in search results, not on the page.",
      options: {collapsible: true, collapsed: false},
    },
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      fieldset: 'metadata',
      description: "The page's name in the browser tab and in search results.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 2,
      fieldset: 'metadata',
      description: 'A sentence or two for search results.',
    }),
    defineField({
      name: 'slug',
      title: 'URL',
      type: 'slug',
      description: 'The part after the domain: "pricing" makes the page /pricing.',
      options: {source: 'title'},
      validation: (rule) =>
        rule.required().custom((slug) => {
          const current = slug?.current
          if (!current) return true
          if (!SLUG.test(current)) return 'Use lowercase letters, numbers and hyphens, with "/" between parts'
          if (CODE_PAGE_URLS.includes(`/${current}`)) return `/${current} is a page in code`
          return true
        }),
    }),
    widgetList,
  ],
  preview: {
    select: {title: 'title', slug: 'slug.current'},
    prepare: ({title, slug}: {title?: string; slug?: string}) => ({
      title: title || 'Untitled page',
      subtitle: slug ? `/${slug}` : 'No URL yet',
    }),
  },
})
