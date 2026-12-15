import {defineType} from 'sanity'
import {footerDefinition} from '../../web/src/content/footer'
import {headerDefinition} from '../../web/src/content/header'
import {siteDefinition} from '../../web/src/content/site'
import {stringsDefinition} from '../../web/src/content/strings'
import {titleOf, toFields} from './widgets'

// The parts every page has: one document each, with the fields defined in web/src/content: the
// header, the footer, the UI strings (labels and hints the widgets show) and the site settings (the
// business's contacts and locations).
const titles: Record<string, string> = {strings: 'Site strings', site: 'Site settings'}

export const headerFooterTypes = [
  headerDefinition,
  footerDefinition,
  stringsDefinition,
  siteDefinition,
].map(({name, fields}) =>
  defineType({
    name,
    title: titles[name] ?? titleOf(name),
    type: 'document',
    fields: toFields(fields),
    preview: {prepare: () => ({title: titles[name] ?? titleOf(name)})},
  }),
)
