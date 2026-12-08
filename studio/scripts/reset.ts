// Resets documents in Sanity to their content in code, replacing what is there: the pages in
// web/src/content/pages/index.ts, the header and the footer.
//   bun run reset home                     → a draft of Home, to review and publish in Studio
//   bun run reset home header --publish    → publishes them straight away
//   bun run reset all                      → every document with content in code
//   bun run reset home --dry-run           → prints the documents, writes nothing
// Names can also be separated by commas: home,header,footer.
import {readFile} from 'node:fs/promises'
import {basename, resolve} from 'node:path'
import {getCliClient} from 'sanity/cli'
import type {PageContent} from '../../web/src/content/definePage'
import {footer, footerDefinition} from '../../web/src/content/footer'
import {header, headerDefinition} from '../../web/src/content/header'
import pages from '../../web/src/content/pages'
import {buildFieldsDocument, buildPage, imageUrls, type ImageOf} from './pageDocument'

// Every document with content in code, by name (its document id).
const inCode: Record<string, (imageOf: ImageOf) => Record<string, unknown> & {_id: string; _type: string}> = {
  ...Object.fromEntries(
    Object.entries(pages).map(([name, content]) => [
      name,
      (imageOf: ImageOf) => buildPage(name, content as unknown as PageContent, imageOf),
    ]),
  ),
  header: (imageOf) => buildFieldsDocument('header', headerDefinition.fields, header, imageOf),
  footer: (imageOf) => buildFieldsDocument('footer', footerDefinition.fields, footer, imageOf),
}

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const publish = args.includes('--publish')
const names = args.filter((arg) => !arg.startsWith('--')).flatMap((arg) => arg.split(',')).filter(Boolean)

const known = Object.keys(inCode)
const usage = `Usage: bun run reset <${known.join('|')}|all>... [--publish] [--dry-run]`

const unknown = names.filter((name) => name !== 'all' && !known.includes(name))
if (!names.length || unknown.length) {
  if (unknown.length) console.error(`Nothing named "${unknown.join('", "')}" in code. Names: ${known.join(', ')}`)
  console.error(usage)
  process.exit(1)
}

const selected = names.includes('all') ? known : [...new Set(names)]

const client = getCliClient({apiVersion: '2025-02-19'})

// An image in code is a URL, or a path in web/public such as "/images/logo.svg".
const readImage = async (url: string) => {
  if (url.startsWith('/')) {
    return {data: await readFile(resolve(process.cwd(), '../web/public', `.${url}`)), filename: basename(url)}
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Couldn't download ${url}: ${response.status}`)
  const filename = new URL(url).pathname.split('/').filter(Boolean).join('-')
  return {data: Buffer.from(await response.arrayBuffer()), filename}
}

// Each image is uploaded once; after that it is found by its URL in code.
const uploadImage = async (url: string) => {
  const found = await client.fetch<string | null>(
    '*[_type == "sanity.imageAsset" && source.id == $url][0]._id',
    {url},
  )
  if (found) return found
  const {data, filename} = await readImage(url)
  const asset = await client.assets.upload('image', data, {filename, source: {name: 'code', id: url, url}})
  console.info(`Uploaded ${url}`)
  return asset._id
}

const refs = new Map<string, string>()
if (!dryRun) {
  for (const url of new Set(selected.flatMap((name) => imageUrls(inCode[name]!)))) {
    refs.set(url, await uploadImage(url))
  }
}

const documents = selected.map((name) =>
  inCode[name]!((url) => ({
    _type: 'image',
    asset: {_type: 'reference', _ref: refs.get(url) ?? url},
  })),
)

const {dataset} = client.config()
const list = selected.join(', ')
if (dryRun) {
  console.info(JSON.stringify(documents, null, 2))
} else {
  // One transaction: either every document is reset or none is.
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
