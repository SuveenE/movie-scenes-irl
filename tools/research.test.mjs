import assert from 'node:assert/strict'
import test from 'node:test'
import { readdirSync, readFileSync } from 'node:fs'
import data from '../research/films.json' with { type: 'json' }
import { imdbRank } from '../src/catalog/chart.ts'
import { findRequests, suggestionLink } from '../src/catalog/research.ts'

test('requests point to public source pages and stay separate from published guides', () => {
  const ids = new Set()
  const titles = new Set()
  const key = row => row.film.toLowerCase() + ' ' + row.year
  for (const path of readdirSync('data', { recursive: true }).filter(p => p.endsWith('.json'))) {
    const guide = JSON.parse(readFileSync('data/' + path, 'utf8'))
    ids.add(guide.imdb)
    titles.add(key(guide))
  }
  for (const row of data) {
    assert.match(row.imdb, /^tt\d+$/)
    assert.ok(!ids.has(row.imdb) && !titles.has(key(row)), 'Duplicate film ' + row.film)
    ids.add(row.imdb)
    titles.add(key(row))
    assert.ok(row.film.trim() && Number.isInteger(row.year) && row.year >= 1888 && row.year <= 2100)
    assert.equal(Boolean(row.frames), !row.trailer)
    const source = new URL(row.frames ?? row.trailer)
    assert.equal(source.protocol, 'https:')
    assert.ok(!source.username && !source.password)
    assert.doesNotMatch(source.pathname, /\.(jpg|jpeg|png|gif|webp|avif|mp4|mov)$/i)
    assert.equal(Boolean(row.metatake), Boolean(row.place))
    if (row.metatake) assert.match(row.metatake, /^[a-z0-9-]+$/)
    if (row.trailer) assert.equal(source.hostname, 'www.youtube.com')
    for (const field of Object.keys(row)) {
      assert.ok(['film','year','imdb','place','metatake','frames','trailer'].includes(field))
    }
  }
})

test('research search combines decades with the ranking cutoff and location', () => {
  const fixture = [
    { film: 'City', year: 2007, imdb: 'tt0111161', place: 'Montréal' },
    { film: 'City 2', year: 1999, imdb: 'tt0000000' },
    { film: 'City 3', year: 2011, imdb: 'tt0468569', place: 'Montréal' },
  ]
  assert.equal(findRequests(fixture, 'city', [1990, 2000], 250).length, 1)
  assert.deepEqual(findRequests(fixture, 'Montreal city', [2010, 2000], 200).map(r => imdbRank(r.imdb)), [1, 3])
  const row = data.find(r => r.place && r.frames)
  const form = new URL(suggestionLink(row))
  assert.equal(form.searchParams.get('template'), 'scene.yml')
  assert.equal(form.searchParams.get('location'), row.place)
  assert.ok(form.searchParams.get('evidence').includes(row.frames))
})
