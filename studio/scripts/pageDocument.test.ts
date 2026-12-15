/// <reference types="bun" />
import {afterEach, beforeEach, expect, spyOn, test} from 'bun:test'
import {definePage, listPage, localizeWidget} from '../../web/src/content/definePage'
import {home} from '../../web/src/content/pages/home'
import {footer, footerDefinition} from '../../web/src/content/footer'
import {header, headerDefinition} from '../../web/src/content/header'
import {DEFAULT_LOCALE, LOCALES} from '../../web/src/content/locales'
import {localize} from '../../web/src/content/localize'
import widgets from '../../web/src/content/widgets'
import {site, siteDefinition} from '../../web/src/content/site'
import {getSiteParts} from '../../web/src/source'
import {strings, stringsDefinition} from '../../web/src/content/strings'
import {sanity} from '../../web/src/sources/sanity'
import {
  assetUrls,
  buildFieldsDocument,
  buildPage,
  mergeLocale,
  type AssetKind,
} from './pageDocument'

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
    // Resized by Sanity: the site reads an image in the widths up to its own (600px here).
    cdnUrls.set(
      url,
      `https://cdn.sanity.io/images/project/dataset/${hash}-600x400.jpg?w=600&auto=format`,
    )
    return {_type: 'image', asset: {_type: 'reference', _ref: `image-${hash}-600x400-jpg`}}
  }
  // Content in code as the site reads it back: files on the CDN, images with their size and widths.
  const read = (value: unknown): unknown => {
    if (typeof value === 'string') return cdnUrls.get(value) ?? value
    if (Array.isArray(value)) return value.map(read)
    if (!value || typeof value !== 'object') return value
    const fields = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, read(item)]))
    const isImage = 'src' in value && String(fields.src).includes('/images/')
    if (!isImage) return fields
    const base = String(fields.src).split('?')[0]
    const srcset = `${base}?w=400&auto=format 400w, ${base}?w=600&auto=format 600w`
    return {...fields, width: 600, height: 400, srcset}
  }
  const onCdn = <T>(value: T) => read(value) as T
  return {cdnUrls, assetOf, onCdn}
}

test('widget ids in code become keys, image URLs become images, and the page has its locales', () => {
  const document = buildPage('home', home, fakeUploads().assetOf)
  expect(document._id).toBe('home')
  expect(document.locales).toEqual([...LOCALES])
  expect(document.widgets.map(({_key}) => _key)).toEqual(listPage(home).widgets.map(({id}) => id))
  const features = document.widgets.find(({_type}) => _type === 'helloFeatures') as Record<
    string,
    any
  >
  expect(features.features.map(({_key}: {_key: string}) => _key)).toEqual(['f1', 'f2', 'f3'])
  expect(features.features[0].image.en_ae.asset._ref).toMatch(/^image-/)
  expect(features.features[0].image.ar_ae.alt).toBe('خزانة خوادم مع شيفرة برمجية')
})

test('translated fields hold every locale; one value in code goes into each', () => {
  const page = definePage(
    {
      HelloBanner: {
        heading: {'en-ae': 'Hi', 'ar-ae': 'مرحباً'},
        subheading: 'Same',
        cta: {label: {'en-ae': 'Go', 'ar-ae': 'اذهب'}, href: '/about'},
        backgroundImage: {src: '/images/a.jpg'},
        accentColor: '#fff',
      },
    },
    {locales: ['en-ae']},
  )
  const document = buildPage('promo', page, fakeUploads().assetOf)
  expect(document.locales).toEqual(['en-ae'])
  expect(document.widgets[0]).toMatchObject({
    heading: {en_ae: 'Hi', ar_ae: 'مرحباً'},
    subheading: {en_ae: 'Same', ar_ae: 'Same'},
    cta: {label: {en_ae: 'Go', ar_ae: 'اذهب'}, href: '/about'},
    // One image for every locale: the default locale's, which the others use.
    backgroundImage: {en_ae: {_type: 'image'}},
    accentColor: '#fff',
  })
  expect((document.widgets[0] as Record<string, any>).backgroundImage).not.toHaveProperty('ar_ae')
})

test('the site reads back the content in code, in every locale', async () => {
  const {assetOf, onCdn} = fakeUploads()
  const document = buildPage('home', home, assetOf)
  const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async () =>
    Response.json({result: document})) as unknown as typeof fetch)
  try {
    const read = (await sanity.getListPage('home'))!
    expect(read.locales).toEqual([...LOCALES])
    for (const locale of LOCALES) {
      // The same content, with images on Sanity's CDN instead of their URLs in code.
      const code = onCdn(listPage(home, locale))
      expect(localize(widgets.pageHead.fields, read.head!, locale)).toEqual(
        code.head as Record<string, unknown>,
      )
      expect(
        read.widgets!.map(({id, type, data}) => ({
          id,
          type,
          data: localizeWidget(type, data, locale),
        })),
      ).toEqual(code.widgets)
    }
  } finally {
    fetchSpy.mockRestore()
  }
})

test('the site reads back the header, footer, strings and site settings in code, in every locale', async () => {
  const {assetOf, onCdn} = fakeUploads()
  const documents = [
    buildFieldsDocument('header', headerDefinition.fields, header, assetOf),
    buildFieldsDocument('footer', footerDefinition.fields, footer, assetOf),
    buildFieldsDocument('strings', stringsDefinition.fields, strings, assetOf),
    buildFieldsDocument('site', siteDefinition.fields, site, assetOf),
  ]
  expect(documents[0]?._id).toBe('header')
  const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async () =>
    Response.json({result: documents})) as unknown as typeof fetch)
  try {
    const read = await getSiteParts()
    for (const locale of LOCALES) {
      expect(localize(headerDefinition.fields, read.header, locale)).toEqual(
        onCdn(localize(headerDefinition.fields, header, locale)),
      )
      expect(localize(footerDefinition.fields, read.footer, locale)).toEqual(
        onCdn(localize(footerDefinition.fields, footer, locale)),
      )
      expect(localize(stringsDefinition.fields, read.strings, locale)).toEqual(
        localize(stringsDefinition.fields, strings, locale),
      )
      expect(localize(siteDefinition.fields, read.site, locale)).toEqual(
        localize(siteDefinition.fields, site, locale),
      )
    }
  } finally {
    fetchSpy.mockRestore()
  }
})

test('images and videos keep their alt text, poster and title; a date stays as it is', async () => {
  const fields = {
    clip: {type: 'video', localized: false},
    photo: {type: 'image', localized: false},
    launch: {type: 'date'},
  } as const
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

test('--locale changes one locale only: other locales, shared values and Sanity-only widgets stay', () => {
  const existing = {
    _id: 'home',
    _type: 'home',
    locales: ['en-ae'],
    pageHead: {_type: 'pageHead', title: {en_ae: 'Edited', ar_ae: 'قديم'}},
    widgets: [
      {_key: 'only-in-sanity', _type: 'helloFeatures', heading: {en_ae: 'Q'}},
      {
        _key: 'HelloBanner',
        _type: 'helloBanner',
        heading: {en_ae: 'Edited heading'},
        accentColor: '#000',
        cta: {label: {en_ae: 'Edited'}, href: '/edited'},
      },
    ],
  }
  const fromCode = {
    _id: 'home',
    _type: 'home',
    locales: ['en-ae', 'ar-ae'],
    pageHead: {_type: 'pageHead', title: {en_ae: 'Code', ar_ae: 'من الشيفرة'}},
    widgets: [
      {
        _key: 'HelloBanner',
        _type: 'helloBanner',
        heading: {en_ae: 'Code heading', ar_ae: 'عنوان'},
        accentColor: '#fff',
        cta: {label: {en_ae: 'Go', ar_ae: 'اذهب'}, href: '/code'},
      },
      {_key: 'only-in-code', _type: 'helloFeatures', heading: {ar_ae: 'x'}},
    ],
  }
  expect(mergeLocale(existing as Record<string, unknown>, fromCode, 'ar-ae')).toEqual({
    _id: 'home',
    _type: 'home',
    locales: ['en-ae', 'ar-ae'],
    pageHead: {_type: 'pageHead', title: {en_ae: 'Edited', ar_ae: 'من الشيفرة'}},
    widgets: [
      {_key: 'only-in-sanity', _type: 'helloFeatures', heading: {en_ae: 'Q'}},
      {
        _key: 'HelloBanner',
        _type: 'helloBanner',
        heading: {en_ae: 'Edited heading', ar_ae: 'عنوان'},
        accentColor: '#000',
        cta: {label: {en_ae: 'Edited', ar_ae: 'اذهب'}, href: '/edited'},
      },
    ],
  })
})
