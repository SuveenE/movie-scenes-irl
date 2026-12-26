import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { photoSchema, sceneSchema, withRemoteImages } from '../src/catalog/schema.ts'

const sample = JSON.parse(readFileSync('data/guides/tears-of-steel.json', 'utf8'))

test('a lead can omit a frame, but an incomplete frame cannot ship', () => {
  const lead = { ...sample, frame: undefined }
  assert.ok(sceneSchema.safeParse(lead).success)
  for (const frame of [{}, { ...sample.frame, license: '' }, { ...sample.frame, file: '../still.webp' }]) {
    assert.ok(!sceneSchema.safeParse({ ...sample, frame }).success)
  }
})

test('rejects invalid points, unsafe links and unrecognized fields', () => {
  for (const change of [{ lat: 91 }, { lon: -181 }, { source: 'javascript:void(0)' }, { approved: true }]) {
    assert.ok(!sceneSchema.safeParse({ ...sample, ...change }).success)
  }
})

test('a location photo must include an author, accessible description and supported license', () => {
  const photo = JSON.parse(readFileSync('data-credits/asia-photos.json', 'utf8')).equals
  assert.ok(photoSchema.safeParse(photo).success)
  for (const change of [{ credit: '' }, { alt: '' }, { file: '../outside.webp' }, { licenseUrl: 'https://example.org/' }]) {
    assert.ok(!photoSchema.safeParse({ ...photo, ...change }).success)
  }
})

const lead = { ...sample, frame: undefined }
const remote = {
  url: 'https://example.org/film.jpg', source: 'https://example.org/source',
  credit: 'Example Film', alt: 'A pair of figures on the bridge',
}

test('remote images join by scene ID while preserving ordering and separate credits', () => {
  const still = { ...remote, note: 'Trailer frame' }
  const view = { ...remote, url: 'https://example.org/view.jpg', credit: 'Example Photographer' }
  const next = { ...lead, id: 'second' }
  const result = withRemoteImages([next, lead], { [lead.id]: still }, { [lead.id]: view })
  assert.deepEqual(result, [next, { ...lead, still, placeView: view }])
  assert.deepEqual(withRemoteImages([lead], {}, {}), [lead])
})

test('remote images require HTTPS links and attribution, and reject undocumented fields', () => {
  for (const change of [{ url: 'http://example.org/a.jpg' }, { source: 'javascript:void(0)' },
    { credit: ' ' }, { alt: '' }, { note: '' }, { evidence: 'internal' }]) {
    const manifest = { [lead.id]: { ...remote, ...change } }
    assert.throws(() => withRemoteImages([lead], manifest, {}))
    assert.throws(() => withRemoteImages([lead], {}, manifest))
  }
})

test('remote manifests reject orphan IDs, local media conflicts and repeated film frames', () => {
  const refs = { [lead.id]: remote }
  assert.throws(() => withRemoteImages([], refs, {}), /Unknown scene/)
  assert.throws(() => withRemoteImages([], {}, refs), /Unknown scene/)
  assert.throws(() => withRemoteImages([sample], refs, {}), /local frame/)
  assert.throws(() => withRemoteImages([{ ...lead, photo: {} }], {}, refs), /local photo/)
  const second = { ...lead, id: 'second' }
  const repeated = { ...refs, second: { ...remote, url: remote.url + '#frame' } }
  assert.throws(() => withRemoteImages([lead, second], repeated, {}), /Duplicate still URL/)
})
