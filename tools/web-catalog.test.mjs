import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
