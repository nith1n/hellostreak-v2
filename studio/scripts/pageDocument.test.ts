/// <reference types="bun" />
import {afterEach, beforeEach, expect, spyOn, test} from 'bun:test'
import {listPage} from '../../web/src/content/definePage'
import {home} from '../../web/src/content/pages/home'
import {footer, footerDefinition} from '../../web/src/content/footer'
import {header, headerDefinition} from '../../web/src/content/header'
import {DEFAULT_LOCALE} from '../../web/src/content/locales'
import {localize} from '../../web/src/content/localize'
import {getHeaderAndFooter} from '../../web/src/source'
import {sanity} from '../../web/src/sources/sanity'
import {assetUrls, buildFieldsDocument, buildPage, type AssetKind} from './pageDocument'

const ENV = ['CMS', 'SANITY_PROJECT_ID', 'SANITY_DATASET'] as const
const saved = ENV.map((name) => process.env[name])

beforeEach(() => {
  process.env.CMS = 'sanity'
  process.env.SANITY_PROJECT_ID = 'project'
  process.env.SANITY_DATASET = 'dataset'
})

afterEach(() => {
  ENV.forEach((name, i) => {
    if (saved[i] === undefined) delete process.env[name]
    else process.env[name] = saved[i]
  })
})

// Stands in for uploading: each image or video URL gets one asset id, and the CDN URL the site reads back.
const fakeUploads = () => {
  const cdnUrls = new Map<string, string>()
  const hashes = new Map<string, string>()
  const assetOf = (url: string, kind: AssetKind = 'image') => {
    const hash = hashes.get(url) ?? `h${hashes.size}`
    hashes.set(url, hash)
    if (kind === 'file') {
      cdnUrls.set(url, `https://cdn.sanity.io/files/project/dataset/${hash}.mp4`)
      return {_type: 'file', asset: {_type: 'reference', _ref: `file-${hash}-mp4`}}
    }
    cdnUrls.set(url, `https://cdn.sanity.io/images/project/dataset/${hash}-600x400.jpg`)
    return {_type: 'image', asset: {_type: 'reference', _ref: `image-${hash}-600x400-jpg`}}
  }
  // Content in code as the site reads it back: files on the CDN, images with their size.
  const read = (value: unknown): unknown => {
    if (typeof value === 'string') return cdnUrls.get(value) ?? value
    if (Array.isArray(value)) return value.map(read)
    if (!value || typeof value !== 'object') return value
    const fields = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, read(item)]))
    const isImage = 'src' in value && String(fields.src).includes('/images/')
    return isImage ? {...fields, width: 600, height: 400} : fields
  }
  const onCdn = <T,>(value: T) => read(value) as T
  return {cdnUrls, assetOf, onCdn}
}

test('widget ids in code become keys, and image URLs become images', () => {
  const document = buildPage('home', home, fakeUploads().assetOf)
  expect(document._id).toBe('home')
  expect(document.widgets.map(({_key}) => _key)).toEqual(listPage(home, DEFAULT_LOCALE).widgets.map(({id}) => id))
  const features = document.widgets.find(({_type}) => _type === 'helloFeatures') as Record<string, any>
  expect(features.features.map(({_key}: {_key: string}) => _key)).toEqual(['f1', 'f2', 'f3'])
  expect(features.features[0].image.asset._ref).toMatch(/^image-/)
})

test('the site reads back the content in code, in the default locale', async () => {
  const {assetOf, onCdn} = fakeUploads()
  const document = buildPage('home', home, assetOf)
  const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async () =>
    Response.json({result: document})) as unknown as typeof fetch)
  try {
    // The same content, with images on Sanity's CDN instead of their URLs in code.
    expect(await sanity.getListPage('home')).toEqual(onCdn(listPage(home, DEFAULT_LOCALE)))
  } finally {
    fetchSpy.mockRestore()
  }
})

test('the site reads back the header and footer in code', async () => {
  const {assetOf, onCdn} = fakeUploads()
  const documents = [
    buildFieldsDocument('header', headerDefinition.fields, header, assetOf),
    buildFieldsDocument('footer', footerDefinition.fields, footer, assetOf),
  ]
  expect(documents[0]?._id).toBe('header')
  const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async () =>
    Response.json({result: documents})) as unknown as typeof fetch)
  try {
    // Until the schema has a field per locale, Sanity holds the default locale's content.
    expect(await getHeaderAndFooter()).toEqual(
      onCdn({
        header: localize(headerDefinition.fields, header, DEFAULT_LOCALE),
        footer: localize(footerDefinition.fields, footer, DEFAULT_LOCALE),
      }),
    )
  } finally {
    fetchSpy.mockRestore()
  }
})

test('images and videos keep their alt text, poster and title; a date stays as it is', async () => {
  const fields = {clip: {type: 'video'}, photo: {type: 'image'}, launch: {type: 'date'}} as const
  const data = {
    clip: {src: '/videos/intro.mp4', poster: '/images/poster.jpg', title: 'Product tour'},
    photo: {src: '/images/team.jpg', alt: 'The team', width: 1200, height: 800},
    launch: '2026-12-08',
  }
  const {assetOf, onCdn} = fakeUploads()
  const document = buildFieldsDocument('promo', fields, data, assetOf)
  // Sizes come from the uploaded file, so they aren't stored.
  expect(document).toMatchObject({
    clip: {_type: 'file', poster: {_type: 'image'}, title: 'Product tour'},
    photo: {_type: 'image', alt: 'The team'},
    launch: '2026-12-08',
  })
  expect((document as Record<string, unknown>).photo).not.toHaveProperty('width')
  expect(assetUrls((assetOf) => buildFieldsDocument('promo', fields, data, assetOf))).toEqual([
    {url: '/videos/intro.mp4', kind: 'file'},
    {url: '/images/poster.jpg', kind: 'image'},
    {url: '/images/team.jpg', kind: 'image'},
  ])
  const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async () =>
    Response.json({result: [document]})) as unknown as typeof fetch)
  try {
    expect((await sanity.getDocuments({promo: fields})).promo).toEqual(
      onCdn({...data, photo: {src: data.photo.src, alt: 'The team'}}),
    )
  } finally {
    fetchSpy.mockRestore()
  }
})
