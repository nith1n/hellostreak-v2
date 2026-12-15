/// <reference types="bun" />
import {expect, test} from 'bun:test'
import {LOCALES} from '../../web/src/content/locales'
import {missingLocales, tickedLocales} from './localeFields'
import {slugProblem} from './page'

const IMAGE = {_type: 'image', asset: {_type: 'reference', _ref: 'image-a-1x1-jpg'}}

test('a document is in its ticked locales; one without a Locales field in every locale', () => {
  expect(tickedLocales({locales: ['ar-ae']})).toEqual(['ar-ae'])
  expect(tickedLocales({})).toEqual(LOCALES)
})

test('a required translated field must be filled in the ticked locales only', () => {
  expect(missingLocales({en_ae: 'Hi'}, ['en-ae', 'ar-ae'])).toEqual(['ar-ae'])
  expect(missingLocales({en_ae: 'Hi'}, ['en-ae'])).toEqual([])
  expect(missingLocales({en_ae: 'Hi', ar_ae: ''}, ['en-ae', 'ar-ae'])).toEqual(['ar-ae'])
  expect(missingLocales(undefined, ['en-ae'])).toEqual(['en-ae'])
  expect(missingLocales({ar_ae: ['a']}, ['ar-ae'])).toEqual([])
})

test("an image counts once it has a file, and a locale without one uses the default locale's", () => {
  expect(missingLocales({en_ae: {_type: 'image'}}, ['en-ae'], true)).toEqual(['en-ae'])
  expect(missingLocales({en_ae: IMAGE}, ['en-ae', 'ar-ae'], true)).toEqual([])
  expect(missingLocales({ar_ae: IMAGE}, ['en-ae', 'ar-ae'], true)).toEqual(['en-ae'])
})

test("a page's slug can't start with a locale's prefix", () => {
  expect(slugProblem('pricing')).toBeUndefined()
  expect(slugProblem('ar-ae/offers')).toContain("locale's prefix")
  expect(slugProblem('ar-ae')).toContain("locale's prefix")
  expect(slugProblem('contact')).toContain('page in code')
  expect(slugProblem('Bad Slug')).toContain('lowercase')
})
