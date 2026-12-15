import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes'
import {codePages} from './schemaTypes/codePages'
import {dataset, projectId} from './env'

// Documents that exist once, with a fixed document id: editors can't create, copy or delete them.
// The pages in code (Home, Contact…), then the header, footer, UI strings and site settings.
const SINGLE_PAGES = codePages
const SITE_PARTS = [
  {type: 'header', title: 'Header'},
  {type: 'footer', title: 'Footer'},
  {type: 'strings', title: 'Site strings'},
  {type: 'site', title: 'Site settings'},
]
const isSingle = (type: string) =>
  [...SINGLE_PAGES, ...SITE_PARTS].some((single) => single.type === type)
const HIDDEN_ACTIONS = ['duplicate', 'delete', 'unpublish']

export default defineConfig({
  name: 'default',
  title: 'hello-streak-v2',

  projectId,
  dataset,

  plugins: [
    structureTool({
      structure: (S) => {
        const single = ({type, title}: {type: string; title: string}) =>
          S.listItem()
            .id(type)
            .title(title)
            .child(S.document().schemaType(type).documentId(type).title(title))
        return S.list()
          .title('Content')
          .items([
            ...SINGLE_PAGES.map(single),
            S.documentTypeListItem('page').title('Pages'),
            S.divider(),
            ...SITE_PARTS.map(single),
          ])
      },
    }),
    visionTool(),
  ],

  document: {
    actions: (actions, {schemaType}) =>
      isSingle(schemaType)
        ? actions.filter(({action}) => !action || !HIDDEN_ACTIONS.includes(action))
        : actions,
    newDocumentOptions: (options) => options.filter(({templateId}) => !isSingle(templateId)),
  },

  schema: {
    types: schemaTypes,
  },
})
