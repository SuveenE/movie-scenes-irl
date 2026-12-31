import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sceneSchema } from '../src/catalog/schema.ts'
import { webCatalog } from './web-catalog.mjs'

const read = file => JSON.parse(readFileSync(file, 'utf8'))
const catalog = read('src/catalog/generated.json')
const featured = read('src/catalog/featured.json')

test('the initial index and on-demand guides preserve every published scene and filter', () => {
  const { initial, listings, pages } = webCatalog(catalog, featured)
  assert.deepEqual(initial.map(s => s.id).sort(), [...featured].sort())
  assert.equal(initial.length + pages.flat().length, catalog.length)
  assert.equal(listings.length, catalog.length)
  for (const [i, listing] of listings.entries()) {
    const rows = listing.page === undefined ? initial : pages[listing.page]
    const scene = rows.find(s => s.id === listing.id)
    assert.equal(scene, catalog[i])
    assert.equal(listing.hasFrame, Boolean(scene.frame || scene.still?.kind === 'frame'))
    const paired = (scene.photo || scene.placeView) && (scene.frame || scene.still?.kind === 'frame')
    assert.equal(!!listing.quick, !!paired && !scene.filesOnly && !scene.still?.linkedPreview &&
      scene.ease >= 4 && ['aligned', 'similar'].includes(scene.angle))
    assert.equal(listing.thumbnail, scene.photo ? '/places/' + scene.photo.file :
      scene.placeView?.screenPosition ? undefined : scene.placeView?.url)
    assert.equal('credits' in listing || 'analysis' in listing || 'still' in listing, false)
  }
})

test('a shared file or a source-only photo cannot be used as a thumbnail', () => {
  const { listings } = webCatalog([
    { id: 'shared', placeView: { screenPosition: 'top', url: 'private' } },
    { id: 'blocked', sourceOnly: { location: { source: 'page' } } },
  ], [])
  assert.ok(listings.every(s => !s.thumbnail))
})

test('a camera position requires dated evidence and valid coordinates', () => {
  const spot = sceneSchema.shape.cameraSpot
  const fixture = { lat: 15, lon: 100, heading: 150, verifiedOn: '2026-04-22', source: 'https://example.com', note: 'By the gate.' }
  assert.ok(spot.safeParse(fixture).success)
  for (const change of [{ source: undefined }, { lat: 92 }, { lon: -185 }, { heading: 360 }, { verifiedOn: '2026-02-30' }]) {
    assert.equal(spot.safeParse({ ...fixture, ...change }).success, false)
  }
})

test('each city page resolves to the same public guides as Explore', async () => {
  const { cityGroups } = await import('./destinations.mjs')
  const { createSearch } = await import('../src/catalog/search.ts')
  const groups = cityGroups(catalog)
  const { search } = createSearch(catalog)
  assert.equal(groups.flatMap(group => group.items).length, catalog.length)
  for (const { items, q } of groups) {
    assert.deepEqual(items.map(s => s.id), search(catalog, q).map(s => s.id), q)
  }
})
