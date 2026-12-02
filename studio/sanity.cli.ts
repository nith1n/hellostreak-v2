import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: '29qh9g9v',
    dataset: process.env.SANITY_STUDIO_DATASET || 'development',
  },
  deployment: {
    /**
     * Enable auto-updates for studios.
     * Learn more at https://www.sanity.io/docs/studio/latest-version-of-sanity#k47faf43faf56
     */
    autoUpdates: true,
  },
})
