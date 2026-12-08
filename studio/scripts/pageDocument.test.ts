/// <reference types="bun" />
import {afterEach, beforeEach, expect, spyOn, test} from 'bun:test'
import {listPage} from '../../web/src/content/definePage'
import {home} from '../../web/src/content/pages/home'
import {footer, footerDefinition} from '../../web/src/content/footer'
import {header, headerDefinition} from '../../web/src/content/header'
import {getHeaderAndFooter} from '../../web/src/source'
import {getSanityListPage} from '../../web/src/sources/sanity'
import {buildFieldsDocument, buildPage} from './pageDocument'

const ENV = ['SANITY_PROJECT_ID', 'SANITY_DATASET'] as const
const saved = ENV.map((name) => process.env[name])

beforeEach(() => {
  process.env.SANITY_PROJECT_ID = 'project'
  process.env.SANITY_DATASET = 'dataset'
})

afterEach(() => {
  ENV.forEach((name, i) => {
    if (saved[i] === undefined) delete process.env[name]
    else process.env[name] = saved[i]
  })
})

// Stands in for uploading: each image URL gets one asset id, and the CDN URL the site reads back.
const fakeUploads = () => {
  const cdnUrls = new Map<string, string>()
  const hashes = new Map<string, string>()
  const imageOf = (url: string) => {
    const hash = hashes.get(url) ?? `h${hashes.size}`
    hashes.set(url, hash)
    cdnUrls.set(url, `https://cdn.sanity.io/images/project/dataset/${hash}-600x400.jpg`)
    return {_type: 'image', asset: {_type: 'reference', _ref: `image-${hash}-600x400-jpg`}}
  }
  return {cdnUrls, imageOf}
}

test('widget ids in code become keys, and image URLs become images', () => {
  const document = buildPage('home', home, fakeUploads().imageOf)
  expect(document._id).toBe('home')
  expect(document.widgets.map(({_key}) => _key)).toEqual(listPage(home).widgets.map(({id}) => id))
  const features = document.widgets.find(({_type}) => _type === 'helloFeatures') as Record<string, any>
  expect(features.features.map(({_key}: {_key: string}) => _key)).toEqual(['f1', 'f2', 'f3'])
  expect(features.features[0].image.asset._ref).toMatch(/^image-/)
})

test('the site reads back the content in code', async () => {
  const {cdnUrls, imageOf} = fakeUploads()
  const document = buildPage('home', home, imageOf)
  const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async () =>
    Response.json({result: document})) as unknown as typeof fetch)
  try {
    const read = await getSanityListPage('home')
    // The same content, with images on Sanity's CDN instead of their URLs in code.
    const expected = JSON.parse(
      JSON.stringify(listPage(home)).replace(/"(https?:[^"]+)"/g, (match, url) =>
        cdnUrls.has(url) ? JSON.stringify(cdnUrls.get(url)) : match,
      ),
    )
    expect(read).toEqual(expected)
  } finally {
    fetchSpy.mockRestore()
  }
})

test('the site reads back the header and footer in code', async () => {
  const {cdnUrls, imageOf} = fakeUploads()
  const documents = [
    buildFieldsDocument('header', headerDefinition.fields, header, imageOf),
    buildFieldsDocument('footer', footerDefinition.fields, footer, imageOf),
  ]
  expect(documents[0]?._id).toBe('header')
  const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async () =>
    Response.json({result: documents})) as unknown as typeof fetch)
  try {
    const read = await getHeaderAndFooter()
    const withCdn = (data: object) => {
      const {logo, ...rest} = data as {logo?: string}
      return {...rest, ...(logo && {logo: cdnUrls.get(logo)})}
    }
    expect(read).toEqual({header: withCdn(header), footer: withCdn(footer)})
  } finally {
    fetchSpy.mockRestore()
  }
})
