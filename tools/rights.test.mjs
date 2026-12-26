import test from 'node:test'
import assert from 'node:assert/strict'
import { inventory } from './rights.mjs'

const source = 'https://example.org/record'
const url = 'https://example.org/asset.jpg'
const license = 'https://creativecommons.org/licenses/by/4.0/'

test('a licensed location does not change the film review status', () => {
  const rows = inventory([{ still: { source, url }, placeView: { source, licenseUrl: license, url } }])
  assert.deepEqual(rows.map(r => r.status), ['commentary review', 'terms linked'])
  assert.ok(!JSON.stringify(rows).includes(url))
})

test('no license version is inferred from an informal credit', () => {
  const rows = inventory([{ frame: { source, license }, placeView: { credit: '(CC BY) Photographer' } }])
  assert.deepEqual(rows.map(r => r.status), ['terms linked', 'photo review'])
})

test('holds omit all media metadata and remain distinct from missing assets', () => {
  const rows = inventory([{ withheld: ['film'], still: { source, url } }])
  assert.deepEqual(rows.map(r => r.status), ['withheld', 'missing'])
  assert.ok(!JSON.stringify(rows).includes(source))
})
