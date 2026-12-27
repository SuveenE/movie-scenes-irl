import { checkCommentary } from './editorial.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { easeRatings, catalogEntrySchema, photoSchema, sceneSchema, withRemoteImages } from '../src/catalog/schema.ts'

const sample = {
  id: 'example', film: 'Test film', year: 2000, place: 'Bridge', city: 'Town', country: 'Example',
  lat: 1, lon: 2, scene: 'Crossing', description: 'Two visitors meet.', source: 'https://example.org/',
  analysis: 'The bridge railing draws attention to a conversation midway across the span.',
  credits: { cinematography: ['Name'], production: ['Example studio'], sources: ['https://example.org/credits'] },
  frame: {
    file: 'example.webp', sha256: 'a'.repeat(64), alt: 'The bridge', credit: 'Artist',
    source: 'https://example.org/frame', license: 'https://example.org/license', edition: 'Web',
    anchors: [0.25, 0.75].map(x => ({ x, y: 0.5, label: 'Post', instruction: 'Align the post.' })),
  },
}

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
  const photo = {
    file: 'example.webp', credit: 'Artist', source: 'https://example.org/place', alt: 'Bridge',
    license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  }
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
  const still = { ...remote, kind: 'frame', note: 'Frame from the first scene' }
  const view = { ...remote, url: 'https://example.org/view.jpg', credit: 'Example Photographer' }
  const next = { ...lead, id: 'second' }
  const result = withRemoteImages([next, lead], { [lead.id]: still }, { [lead.id]: view })
  assert.deepEqual(result, [next, { ...lead, still, placeView: view }])
  assert.deepEqual(withRemoteImages([lead], {}, {}), [lead])
})

test('an angle review needs both images after joining the manifests', () => {
  const scene = { ...lead, angle: 'aligned' }
  const film = { [scene.id]: { ...remote, kind: 'frame' } }
  const photo = { [scene.id]: { ...remote, url: 'https://example.org/view.jpg' } }
  for (const [stills, views] of [[{}, {}], [film, {}], [{}, photo]]) {
    assert.equal(withRemoteImages([scene], stills, views)[0].angle, undefined)
  }
  assert.equal(withRemoteImages([scene], film, photo)[0].angle, 'aligned')
  assert.equal(withRemoteImages([{ ...sample, angle: 'similar' }], {}, photo)[0].angle, 'similar')
  assert.equal(scene.angle, 'aligned')
})

test('remote images require HTTPS links and attribution, and reject undocumented fields', () => {
  for (const change of [{ url: 'http://example.org/a.jpg' }, { source: 'javascript:void(0)' },
    { credit: ' ' }, { alt: '' }, { note: '' }, { evidence: 'internal' }]) {
    const manifest = { [lead.id]: { ...remote, ...change } }
    assert.throws(() => withRemoteImages([lead], { [lead.id]: { ...manifest[lead.id], kind: 'frame' } }, {}))
    assert.throws(() => withRemoteImages([lead], {}, manifest))
  }
})

test('film source types are specific to the on-screen reference', () => {
  const refs = { [lead.id]: { ...remote, kind: 'still' } }
  assert.equal(withRemoteImages([lead], refs, {})[0].still.kind, 'still')
  assert.throws(() => withRemoteImages([lead], {}, refs))
  assert.throws(() => withRemoteImages([lead], { [lead.id]: { ...remote, kind: 'poster' } }, {}))
})

test('only a film reference accepts a display crop with a valid aspect ratio', () => {
  const film = { ...remote, kind: 'frame', screenRatio: 2.4 }
  assert.equal(withRemoteImages([lead], { [lead.id]: film }, {})[0].still.screenRatio, 2.4)
  const stacked = { ...film, screenPosition: 'top' }
  assert.equal(withRemoteImages([lead], { [lead.id]: stacked }, {})[0].still.screenPosition, 'top')
  assert.throws(() => withRemoteImages([lead], { [lead.id]: { ...stacked, screenRatio: undefined } }, {}))
  assert.throws(() => withRemoteImages([lead], { [lead.id]: { ...stacked, screenPosition: 'left' } }, {}))
  for (const screenRatio of [0, -1, Infinity, '2.4']) {
    assert.throws(() => withRemoteImages([lead], { [lead.id]: { ...film, screenRatio } }, {}))
  }
  assert.throws(() => withRemoteImages([lead], {}, { [lead.id]: { ...remote, screenRatio: 2.4 } }))
})

test('remote manifests reject orphan IDs, local media conflicts and repeated film frames', () => {
  const refs = { [lead.id]: { ...remote, kind: 'frame' } }
  const views = { [lead.id]: remote }
  assert.throws(() => withRemoteImages([lead], views, {}))
  assert.throws(() => withRemoteImages([], refs, {}), /Unknown scene/)
  assert.throws(() => withRemoteImages([], {}, views), /Unknown scene/)
  assert.throws(() => withRemoteImages([sample], refs, {}), /local frame/)
  assert.throws(() => withRemoteImages([{ ...lead, photo: {} }], {}, views), /local photo/)
  const second = { ...lead, id: 'second' }
  const repeated = { ...refs, second: { ...remote, kind: 'frame', url: remote.url + '#frame' } }
  assert.throws(() => withRemoteImages([lead, second], repeated, {}), /Duplicate still URL/)
})

test('a paired scene travels in one file and cannot override another credit', () => {
  const still = { ...remote, kind: 'frame' }
  const placeView = { ...remote, url: 'https://example.org/site.webp' }
  const entry = catalogEntrySchema.parse({ ...lead, still, placeView })
  assert.deepEqual(withRemoteImages([entry], {}, {}), [entry])
  assert.throws(() => withRemoteImages([entry], { [entry.id]: still }, {}), /Duplicate still record/)
  assert.throws(() => withRemoteImages([entry], {}, { [entry.id]: placeView }), /Duplicate location view/)
  assert.throws(() => withRemoteImages([{ ...entry, placeView: remote }], {}, {}), /separate location photo/)
  assert.throws(() => withRemoteImages([entry, { ...entry, id: 'second' }], {}, {}), /Duplicate still URL/)
  assert.throws(() => catalogEntrySchema.parse({ ...entry, still: remote }))
  assert.throws(() => catalogEntrySchema.parse({ ...entry, placeView: { ...placeView, license: 'CC0' } }))
})

test('film references need distinct analysis, credit sources and separate browsing photos', () => {
  const still = { ...remote, kind: 'frame' }
  const good = { ...lead, still }
  assert.doesNotThrow(() => checkCommentary([good, { ...lead, analysis: undefined }]))
  for (const change of [{ analysis: undefined }, { analysis: lead.hint }, { credits: undefined },
    { shot: remote.url + '#foo' }, { still: { ...still, source: 'https://example.org/raw.png' } }]) {
    assert.throws(() => checkCommentary([{ ...good, ...change }]))
  }
  assert.throws(() => checkCommentary([good, { ...sample, id: 'copy' }]), /analysis/)
  assert.throws(() => checkCommentary([good, { ...lead, id: 'other', placeView: remote }]), /preview/)
  assert.throws(() => checkCommentary([good, { ...lead, id: 'other', reference: remote.url }]), /raw image/)
  assert.throws(() => checkCommentary([good, { ...sample, frame: { ...sample.frame, license: remote.url } }]), /raw image/)
  for (const change of [{ production: [] }, { sources: [] }, { cinematography: [' '] }, { sources: ['http://example.com'] }]) {
    assert.throws(() => catalogEntrySchema.parse({ ...good, credits: { ...good.credits, ...change } }))
  }
})

test('recreation scores have five levels and clips carry excerpt offsets', () => {
  for (const value of [0, 6, 2.5, '4']) assert.equal(easeRatings.safeParse({ example: value }).success, false)
  assert.equal(easeRatings.safeParse({ example: 5 }).success, true)
  const recreation = { source: sample.source, title: 'By the rail', clip: sample.source }
  assert.equal(sceneSchema.safeParse({ ...sample, recreation }).success, false)
  assert.equal(sceneSchema.safeParse({ ...sample, recreation: { ...recreation, offset: '0:12' } }).success, true)
})

test('one comparison can supply two distinct, credited halves of a single file', () => {
  const still = { ...remote, kind: 'frame', screenPosition: 'bottom', screenRatio: 2.35 }
  const placeView = { ...remote, credit: 'Photographer', screenPosition: 'top', screenRatio: 2.35 }
  const join = (film, photo) => withRemoteImages([lead], { [lead.id]: film }, { [lead.id]: photo })
  const [scene] = join(still, placeView)
  assert.equal(scene.placeView.credit, 'Photographer')
  assert.doesNotThrow(() => checkCommentary([scene]))
  for (const patch of [{screenRatio: 2}, {screenPosition:'bottom'}, {url: remote.url + '?other'}, {screenRatio: undefined}, {screenPosition: undefined}]) {
    assert.throws(() => join(still, {...placeView, ...patch}))
  }
  assert.throws(() => join({...still, linkedPreview: true}, placeView))
  assert.throws(() => join(still, remote))
  assert.throws(() => withRemoteImages([lead], {}, { [lead.id]: placeView }))
  assert.throws(() => checkCommentary([scene, { ...lead, id: 'other', placeView: remote }]), /preview/)
})
