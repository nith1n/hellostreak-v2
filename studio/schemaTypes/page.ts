import {defineField, defineType} from 'sanity'
import {LOCALES} from '../../web/src/content/locales'
import {CODE_PAGE_URLS, PAGE_SLUG} from '../../web/src/content/pages/urls'
import {widgetList} from './codePages'
import {DEFAULT_KEY, localesField, perLocaleField} from './localeFields'

/** What is wrong with a page's slug, if anything. */
export const slugProblem = (slug: string) => {
  if (!PAGE_SLUG.test(slug))
    return 'Use lowercase letters, numbers and hyphens, with "/" between parts'
  if (CODE_PAGE_URLS.includes(`/${slug}`)) return `/${slug} is a page in code`
  if ((LOCALES as readonly string[]).includes(slug.split('/')[0] ?? '')) {
    return `/${slug} starts with a locale's prefix`
  }
  return undefined
}

// A page editors make: the locales it is built in, its metadata, its URL, then its widgets, like Home.
export const page = defineType({
  name: 'page',
  title: 'Page',
  type: 'document',
  fieldsets: [
    {
      name: 'metadata',
      title: 'Metadata',
      description: 'Shown in the browser tab and in search results, not on the page.',
      options: {collapsible: true, collapsed: false},
    },
  ],
  fields: [
    localesField,
    perLocaleField({
      name: 'title',
      title: 'Title',
      fieldset: 'metadata',
      description: "The page's name in the browser tab and in search results.",
      inner: {type: 'string'},
      required: true,
    }),
    perLocaleField({
      name: 'description',
      title: 'Description',
      fieldset: 'metadata',
      description: 'A sentence or two for search results.',
      inner: {type: 'text', rows: 2},
    }),
    defineField({
      name: 'slug',
      title: 'URL',
      type: 'slug',
      description:
        'The part after the domain: "pricing" makes the page /pricing, and /ar-ae/pricing in Arabic.',
      options: {source: `title.${DEFAULT_KEY}`},
      validation: (rule) =>
        rule.required().custom((slug) => {
          const current = slug?.current
          return (current && slugProblem(current)) || true
        }),
    }),
    widgetList,
  ],
  preview: {
    select: {title: `title.${DEFAULT_KEY}`, slug: 'slug.current'},
    prepare: ({title, slug}: {title?: string; slug?: string}) => ({
      title: title || 'Untitled page',
      subtitle: slug ? `/${slug}` : 'No URL yet',
    }),
  },
})
