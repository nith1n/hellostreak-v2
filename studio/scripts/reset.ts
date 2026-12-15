// Resets documents in Sanity to their content in code, replacing what is there: the pages in
// web/src/content/pages/index.ts, the header, the footer, the UI strings and the site settings.
//   bun run reset home                     → a draft of Home, to review and publish in Studio
//   bun run reset home header --publish    → publishes them straight away
//   bun run reset all                      → every document with content in code
//   bun run reset home --dry-run           → prints the documents, writes nothing
//   bun run reset all --locale ar-ae       → only Arabic: the other locales and the widget lists stay
//   bun run reset strings --publish        → the UI strings (web/src/content/strings.ts)
//   bun run reset site --publish           → the site settings (web/src/content/site.ts)
// Names can also be separated by commas: home,header,footer.
import {readFile} from 'node:fs/promises'
import {basename, resolve} from 'node:path'
import {getCliClient} from 'sanity/cli'
import type {PageContent} from '../../web/src/content/definePage'
import {footer, footerDefinition} from '../../web/src/content/footer'
import {header, headerDefinition} from '../../web/src/content/header'
import {isLocale, LOCALES} from '../../web/src/content/locales'
import pages from '../../web/src/content/pages'
import {site, siteDefinition} from '../../web/src/content/site'
import {strings, stringsDefinition} from '../../web/src/content/strings'
import {
  assetUrls,
  buildFieldsDocument,
  buildPage,
  mergeLocale,
  type AssetKind,
  type AssetOf,
} from './pageDocument'

// Every document with content in code, by name (its document id).
const inCode: Record<
  string,
  (assetOf: AssetOf) => Record<string, unknown> & {_id: string; _type: string}
> = {
  ...Object.fromEntries(
    Object.entries(pages).map(([name, content]) => [
      name,
      (assetOf: AssetOf) => buildPage(name, content as unknown as PageContent, assetOf),
    ]),
  ),
  header: (assetOf) => buildFieldsDocument('header', headerDefinition.fields, header, assetOf),
  footer: (assetOf) => buildFieldsDocument('footer', footerDefinition.fields, footer, assetOf),
  strings: (assetOf) => buildFieldsDocument('strings', stringsDefinition.fields, strings, assetOf),
  site: (assetOf) => buildFieldsDocument('site', siteDefinition.fields, site, assetOf),
}

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const publish = args.includes('--publish')
const localeAt = args.indexOf('--locale')
const locale = localeAt >= 0 ? args[localeAt + 1] : undefined
const names = args
  .filter((arg, i) => !arg.startsWith('--') && !(localeAt >= 0 && i === localeAt + 1))
  .flatMap((arg) => arg.split(','))
  .filter(Boolean)

const known = Object.keys(inCode)
const usage = `Usage: bun run reset <${known.join('|')}|all>... [--locale <${LOCALES.join('|')}>] [--publish] [--dry-run]`

if (localeAt >= 0 && (!locale || !isLocale(locale))) {
  console.error(`--locale needs one of: ${LOCALES.join(', ')}`)
  console.error(usage)
  process.exit(1)
}

const unknown = names.filter((name) => name !== 'all' && !known.includes(name))
if (!names.length || unknown.length) {
  if (unknown.length)
    console.error(`Nothing named "${unknown.join('", "')}" in code. Names: ${known.join(', ')}`)
  console.error(usage)
  process.exit(1)
}

const selected = names.includes('all') ? known : [...new Set(names)]

const client = getCliClient({apiVersion: '2025-02-19'})

// An image or video in code is a URL, or a path in web/public such as "/images/logo.svg".
const readFileFromCode = async (url: string) => {
  if (url.startsWith('/')) {
    return {
      data: await readFile(resolve(process.cwd(), '../web/public', `.${url}`)),
      filename: basename(url),
    }
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Couldn't download ${url}: ${response.status}`)
  const filename = new URL(url).pathname.split('/').filter(Boolean).join('-')
  return {data: Buffer.from(await response.arrayBuffer()), filename}
}

// Each image or video is uploaded once; after that it is found by its URL in code.
const upload = async (url: string, kind: AssetKind) => {
  const found = await client.fetch<string | null>('*[_type == $type && source.id == $url][0]._id', {
    type: `sanity.${kind}Asset`,
    url,
  })
  if (found) return found
  const {data, filename} = await readFileFromCode(url)
  const asset = await client.assets.upload(kind, data, {
    filename,
    source: {name: 'code', id: url, url},
  })
  console.info(`Uploaded ${url}`)
  return asset._id
}

const refs = new Map<string, string>()
if (!dryRun) {
  for (const {url, kind} of selected.flatMap((name) => assetUrls(inCode[name]!))) {
    if (!refs.has(`${kind} ${url}`)) refs.set(`${kind} ${url}`, await upload(url, kind))
  }
}

const fromCode = selected.map((name) =>
  inCode[name]!((url, kind) => ({
    _type: kind,
    asset: {_type: 'reference', _ref: refs.get(`${kind} ${url}`) ?? url},
  })),
)

// With --locale, only that locale's values change in the document as it is now: the draft if there
// is one (unless publishing), else the published one.
const documents = []
for (const document of fromCode) {
  if (!locale || !isLocale(locale)) {
    documents.push(document)
    continue
  }
  const draft = publish ? null : await client.getDocument(`drafts.${document._id}`)
  const existing = draft ?? (await client.getDocument(document._id))
  if (!existing) {
    console.error(
      `"${document._id}" isn't in "${client.config().dataset}" yet: reset it without --locale first.`,
    )
    process.exit(1)
  }
  const {_rev, _createdAt, _updatedAt, ...current} = existing
  documents.push({...mergeLocale(current, document, locale), _id: document._id})
}

const {dataset} = client.config()
const list = `${selected.join(', ')}${locale ? ` (${locale} only)` : ''}`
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
