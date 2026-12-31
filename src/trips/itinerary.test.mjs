import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { directions, maxStops, planLink, readTrip, stopLink } from './itinerary.ts'
import { walks } from './walks.ts'

const scenes = JSON.parse(readFileSync(new URL('../catalog/generated.json', import.meta.url), 'utf8'))
const catalog = new Map(scenes.map(s => [s.id, s]))

test('every walk resolves to guide stops in the stated city, in walking order', () => {
  for (const { slug, city, country, stops } of walks) {
    const { items } = readTrip('#trip/' + slug, catalog)
    assert.deepEqual(items.map(s => s.id), stops.map(s => s.id))
    assert.ok(items.every(s => s.city === city && s.country === country))
    const [{ href }] = directions(items, true)
    const { searchParams } = new URL(href)
    assert.equal(searchParams.get('travelmode'), 'walking')
    assert.deepEqual(['origin', 'waypoints', 'destination'].map(k => searchParams.get(k)), items.map(s => s.lat + ',' + s.lon))
  }
})

test('private progress and extraneous URL fields are excluded when sharing a trip', () => {
  const items = scenes.slice(1, 4).reverse()
  const link = planLink(items)
  const trip = readTrip(stopLink(link, 2) + '&saved=123&location=456', catalog)
  assert.deepEqual(trip.items, items)
  assert.equal(trip.active, 2)
  assert.equal(trip.link, link)
  assert.equal(readTrip(trip.link, catalog).active, 0)
})

test('malformed, stale and duplicate stop URLs do not silently change the itinerary', () => {
  const one = planLink(scenes.slice(0, 1))
  for (const url of ['#trip/unknown', '#trip/plan', '#trip/plan?stops=', '#trip/chicago?stop=0',
    '#trip/paris?stop=2.1', '#trip/paris?stop=4', '#trip/chicago?stop=1&stop=2', one + ',missing',
    one + ',' + scenes[0].id, one + '&stops=missing', planLink(scenes.slice(0, maxStops + 1))]) {
    assert.equal(readTrip(url, catalog), undefined, url)
  }
})

test('mobile map links cover each leg once, with at most three waypoints per link', () => {
  for (let n = 1; n <= maxStops; n++) {
    const items = scenes.slice(0, n)
    const legs = directions(items, false)
    assert.equal(legs.length, Math.ceil((n - 1) / 4))
    let next = 1
    for (const { from, to, href } of legs) {
      assert.equal(from, next)
      const { searchParams } = new URL(href)
      assert.ok((searchParams.get('waypoints')?.split('|').length ?? 0) <= 3)
      assert.equal(searchParams.get('destination'), items[to - 1].lat + ',' + items[to - 1].lon)
      next = to
    }
    assert.equal(next, n)
  }
})
