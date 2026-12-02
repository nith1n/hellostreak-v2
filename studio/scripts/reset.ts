// Resets pages in Sanity to their content in code (web/src/content/pages.ts), replacing what is there.
//   bun run reset home                     → a draft of Home, to review and publish in Studio
//   bun run reset home about --publish     → publishes them straight away
//   bun run reset all                      → every page with content in code
//   bun run reset home --dry-run           → prints the documents, writes nothing
// Page names can also be separated by commas: home,about.
import {getCliClient} from 'sanity/cli'
import type {PageContent} from '../../web/src/content/definePage'
import pages from '../../web/src/content/pages'
import {buildPage, imageUrls} from './pageDocument'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const publish = args.includes('--publish')
const names = args.filter((arg) => !arg.startsWith('--')).flatMap((arg) => arg.split(',')).filter(Boolean)

const known = Object.keys(pages)
const usage = `Usage: bun run reset <${known.join('|')}|all>... [--publish] [--dry-run]`

const unknown = names.filter((name) => name !== 'all' && !known.includes(name))
if (!names.length || unknown.length) {
  if (unknown.length) console.error(`No page "${unknown.join('", "')}" in code. Pages: ${known.join(', ')}`)
  console.error(usage)
  process.exit(1)
}

const selected = names.includes('all') ? known : [...new Set(names)]
const contentOf = (name: string) => pages[name as keyof typeof pages] as unknown as PageContent

const client = getCliClient({apiVersion: '2025-02-19'})

// Each image is uploaded once; after that it is found by its URL in code.
const uploadImage = async (url: string) => {
  const found = await client.fetch<string | null>(
    '*[_type == "sanity.imageAsset" && source.id == $url][0]._id',
    {url},
  )
  if (found) return found
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Couldn't download ${url}: ${response.status}`)
  const asset = await client.assets.upload('image', Buffer.from(await response.arrayBuffer()), {
    filename: new URL(url).pathname.split('/').filter(Boolean).join('-'),
    source: {name: 'code', id: url, url},
  })
  console.info(`Uploaded ${url}`)
  return asset._id
}

const refs = new Map<string, string>()
if (!dryRun) {
  for (const url of new Set(selected.flatMap((name) => imageUrls(name, contentOf(name))))) {
    refs.set(url, await uploadImage(url))
  }
}

const documents = selected.map((name) =>
  buildPage(name, contentOf(name), (url) => ({
    _type: 'image',
    asset: {_type: 'reference', _ref: refs.get(url) ?? url},
  })),
)

const {dataset} = client.config()
const list = selected.join(', ')
if (dryRun) {
  console.info(JSON.stringify(documents, null, 2))
} else {
  // One transaction: either every page is reset or none is.
  const transaction = client.transaction()
  for (const document of documents) {
    if (publish) transaction.createOrReplace(document).delete(`drafts.${document._id}`)
    else transaction.createOrReplace({...document, _id: `drafts.${document._id}`})
  }
  await transaction.commit()
  console.info(
    publish
      ? `Published ${list} in "${dataset}" from the content in code.`
      : `Wrote drafts of ${list} in "${dataset}". Review and publish them in Studio.`,
  )
}
