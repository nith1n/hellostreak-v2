import {defineType} from 'sanity'
import {footerDefinition} from '../../web/src/content/footer'
import {headerDefinition} from '../../web/src/content/header'
import {stringsDefinition} from '../../web/src/content/strings'
import {titleOf, toFields} from './widgets'

// The parts every page has: one document each, with the fields defined in web/src/content: the
// header, the footer and the UI strings (labels and hints the widgets show).
const titles: Record<string, string> = {strings: 'Site strings'}

export const headerFooterTypes = [headerDefinition, footerDefinition, stringsDefinition].map(
  ({name, fields}) =>
    defineType({
      name,
      title: titles[name] ?? titleOf(name),
      type: 'document',
      fields: toFields(fields),
      preview: {prepare: () => ({title: titles[name] ?? titleOf(name)})},
    }),
)
