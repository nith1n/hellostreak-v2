import {defineType} from 'sanity'
import {footerDefinition} from '../../web/src/content/footer'
import {headerDefinition} from '../../web/src/content/header'
import {titleOf, toFields} from './widgets'

// The header and footer every page has: one document each, with the fields defined in web/src/content.
export const headerFooterTypes = [headerDefinition, footerDefinition].map(({name, fields}) =>
  defineType({
    name,
    title: titleOf(name),
    type: 'document',
    fields: toFields(fields),
    preview: {prepare: () => ({title: titleOf(name)})},
  }),
)
