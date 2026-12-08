// The Sanity project and dataset Studio and the reset command use, from studio/.env.local
// (see .env.example). The CLI and Studio load that file by themselves.
export const projectId = process.env.SANITY_STUDIO_PROJECT_ID ?? ''
if (!projectId) {
  throw new Error('Set SANITY_STUDIO_PROJECT_ID in studio/.env.local (copy .env.example)')
}

export const dataset = process.env.SANITY_STUDIO_DATASET || 'development'
