import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes'

// Pages that exist once, with a fixed document id: editors can't create, copy or delete them.
const SINGLE_PAGES = [{type: 'home', title: 'Home'}]
const isSinglePage = (type: string) => SINGLE_PAGES.some((page) => page.type === type)
const HIDDEN_ACTIONS = ['duplicate', 'delete', 'unpublish']

export default defineConfig({
  name: 'default',
  title: 'hello-streak-v2',

  projectId: '29qh9g9v',
  dataset: process.env.SANITY_STUDIO_DATASET || 'development',

  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Pages')
          .items(
            SINGLE_PAGES.map(({type, title}) =>
              S.listItem()
                .id(type)
                .title(title)
                .child(S.document().schemaType(type).documentId(type).title(title)),
            ),
          ),
    }),
    visionTool(),
  ],

  document: {
    actions: (actions, {schemaType}) =>
      isSinglePage(schemaType)
        ? actions.filter(({action}) => !action || !HIDDEN_ACTIONS.includes(action))
        : actions,
    newDocumentOptions: (options) => options.filter(({templateId}) => !isSinglePage(templateId)),
  },

  schema: {
    types: schemaTypes,
  },
})
