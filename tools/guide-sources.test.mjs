import { test } from 'node:test'
import assert from 'node:assert/strict'
import { guideSources } from '../src/guide/sources.ts'

test('one link lists all its purposes once, keeping distinct URLs in guide order', () => {
  const source = 'https://www.movieloci.com/1234'
  const shot = source + '#scene'
  const credits = 'https://www.wikidata.org/wiki/Q123'
  assert.deepEqual(guideSources({
    source, still: { source, kind: 'frame' }, shot, reference: shot,
    credits: { sources: [credits, source, credits] }, metatake: 'film', imdb: 'tt1234567',
  }), [
    { href: source, publisher: 'Movieloci', purposes: ['Location', 'Film frame', 'Film credits'] },
    { href: shot, publisher: 'Movieloci', purposes: ['Scene comparison', 'Further reading'] },
    { href: credits, publisher: 'Wikidata', purposes: ['Film credits'] },
    { href: 'https://zenodo.org/records/21336968', publisher: 'Zenodo', purposes: ['Source dataset'] },
    { href: 'https://www.imdb.com/title/tt1234567/mediaindex/', publisher: 'IMDb', purposes: ['Photo gallery'] },
  ])
})

test('a shared still is labeled accurately and separate inline attributions stay inline', () => {
  const source = 'https://moviemaps.org/locations/123'
  const inline = { source: 'https://example.org/image' }
  assert.deepEqual(guideSources({ source, still: { source, kind: 'still' } }), [
    { href: source, publisher: 'MovieMaps', purposes: ['Location', 'Film still'] },
  ])
  assert.deepEqual(guideSources({ source, still: { ...inline, kind: 'frame' }, photo: inline, cue: inline, recreation: inline }), [
    { href: source, publisher: 'MovieMaps', purposes: ['Location'] },
  ])
})

test('publishers match the hostname and distinguish Wikipedia editions', () => {
  const sources = guideSources({
    source: 'https://en.wikipedia.org/wiki/Film',
    shot: 'https://fr.wikipedia.org/wiki/Film',
    reference: 'https://www.imdb.com.example.org/movieloci.com',
    credits: { sources: ['https://notwikipedia.org/wiki/Film'] },
  })
  assert.deepEqual(sources.map(source => source.publisher), [
    'Wikipedia', 'Wikipedia (French)', 'imdb.com.example.org', 'notwikipedia.org',
  ])
})
