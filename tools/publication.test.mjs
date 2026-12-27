import test from 'node:test'
import assert from 'node:assert/strict'
import { publicationCatalog } from './publication.mjs'
import { applyHolds } from './holds.mjs'
import { inventory } from './rights.mjs'

const still = { source: 'https://film-grab.com/article', credit: 'Film', url: 'https://example.org/film.jpg' }
const placeView = { source: 'https://example.org/visit', credit: 'Photographer', url: 'https://example.org/photo.jpg' }
const scene = { id: 'visit', still, placeView, angle: 'aligned', analysis: 'A close crop.', credits: { sources: [still.source] } }
const licensed = { ...placeView, license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' }

test('an unlicensed photo becomes a citation while the separate frame remains available', () => {
  const [published] = publicationCatalog([scene])
  assert.equal(published.still, still)
  assert.equal(published.angle, undefined)
  assert.equal(published.placeView, undefined)
  assert.ok(!JSON.stringify(published).includes(placeView.url))
  const [film, location] = inventory([published])
  assert.equal(film.status, 'commentary use')
  assert.equal(film.analysis, scene.analysis)
  assert.equal(film.licenseUrl, undefined)
  assert.equal(location.status, 'source only')
  assert.equal(location.source, placeView.source)
  assert.equal(location.credit, placeView.credit)
  assert.equal(scene.placeView, placeView)
})

test('all references to a composite are filtered together, even with different fragments', () => {
  const shared = { ...scene, still: { ...still, url: placeView.url + '#film' } }
  const published = publicationCatalog([shared, { ...scene, id: 'other', placeView: licensed }])
  assert.equal(published[0].sourceOnly.film.reason, 'shared photo file')
  assert.equal(published[1].still, still)
  assert.ok(!JSON.stringify(published).includes(placeView.url))
})

test('an unversioned credit or unrelated terms URL cannot activate a photo', () => {
  for (const licenseUrl of ['https://creativecommons.org/licenses/by/', 'https://example.org/terms']) {
    const [published] = publicationCatalog([{ ...scene, placeView: { ...licensed, licenseUrl } }])
    assert.equal(published.placeView, undefined)
  }
  const valid = { ...scene, placeView: licensed }
  assert.deepEqual(publicationCatalog([valid]), [valid])
})

test('a restricted film publisher becomes a link, and a takedown overrides the link', () => {
  const source = 'https://www.bfi.org.uk/features/visit'
  const record = { ...scene, source, still: { ...still, source }, placeView: licensed }
  const [published] = publicationCatalog([record])
  assert.equal(published.sourceOnly.film.source, 'https://www.bfi.org.uk/')
  assert.equal(published.placeView, licensed)
  assert.ok(!JSON.stringify(published).includes(source))
  const held = publicationCatalog(applyHolds([record], { visit: ['film'] }))
  assert.equal(held[0].sourceOnly, undefined)
  assert.equal(inventory(held)[0].status, 'withheld')
})

test('a separate credited photo cannot clear unseen pixels of a composite film file', () => {
  const crop = { ...still, screenPosition: 'top', screenRatio: 1.85 }
  const record = { ...scene, still: crop, placeView: licensed }
  const [published] = publicationCatalog([record])
  assert.equal(published.sourceOnly.film.reason, 'unverified crop')
  assert.equal(published.placeView, licensed)
  const reviewed = { ...record, still: { ...crop, otherPanel: 'location' } }
  assert.deepEqual(publicationCatalog([reviewed]), [reviewed])
  const [held] = publicationCatalog(applyHolds([reviewed], { visit: ['location'] }))
  assert.equal(held.still, undefined)
  assert.equal(held.sourceOnly.location, undefined)
})

test('new film publishers start as citations even with commentary', () => {
  const source = 'https://film-grab.com.example.org/visit'
  const [published] = publicationCatalog([{ ...scene, still: { ...still, source }, placeView: licensed }])
  assert.equal(published.still, undefined)
  assert.equal(published.sourceOnly.film.source, source)
  assert.equal(published.sourceOnly.film.reason, 'new film publisher')
})
