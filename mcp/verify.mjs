import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import catalog from '../src/catalog/generated.json' with { type: 'json' }
import requests from '../research/films.json' with { type: 'json' }
import holds from '../data-holds.json' with { type: 'json' }
import { createAtlas } from './atlas.mjs'

const config = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('./config.mjs', import.meta.url))], { encoding: 'utf8' }))

async function connect(t, mode) {
  const client = new Client({ name: 'atlas-test', version: '1.0' }, { versionNegotiation: { mode } })
  t.after(() => client.close())
  await client.connect(new StdioClientTransport({
    ...config.mcpServers['movie-scenes-irl'],
    cwd: fileURLToPath(new URL('../src/', import.meta.url)),
  }))
  return client
}

async function call(client, name, args) {
  const response = await client.callTool({ name, arguments: args })
  assert.ok(!response.isError, response.content[0].text)
  assert.deepEqual(JSON.parse(response.content[0].text), response.structuredContent)
  return response.structuredContent
}

for (const mode of ['legacy', { pin: '2026-07-28' }]) {
  test('find and open a Chicago guide over stdio with ' + (mode.pin ?? mode) + ' negotiation', async t => {
    const client = await connect(t, mode)
    if (mode.pin) assert.equal(client.getNegotiatedProtocolVersion(), mode.pin)
    const { tools } = await client.listTools()
    assert.deepEqual(tools.map(tool => tool.name), ['search_scenes', 'get_scene', 'search_frame_requests'])
    for (const { annotations } of tools) {
      assert.equal(annotations.readOnlyHint, true)
      assert.equal(annotations.openWorldHint, false)
    }

    const research = await call(client, 'search_frame_requests', { limit: 1 })
    assert.equal(research.requests.length, 1)
    assert.ok(research.notice)
    assert.ok(research.totalFilms > 1)
    assert.equal(research.nextOffset, 1)

    const filters = { query: 'Batman Chicago', scores: [4, 5], decades: [2000, 2020], angles: ['different', 'context'], imdbTop: 200 }
    const page = await call(client, 'search_scenes', filters)
    assert.ok(page.scenes.length > 0)
    assert.ok(page.scenes.every(s => s.city === 'Chicago' && s.ease >= 4 && s.imdbRank <= 200))
    const scene = page.scenes.find(s => s.id === 'the-dark-knight-2008-franklin')
    assert.ok(scene)
    const guide = await call(client, 'get_scene', { id: scene.id })
    assert.equal(guide.id, scene.id)
    assert.ok(guide.hint && guide.caution)
    assert.equal(new URL(guide.maps).searchParams.get('query'), guide.lat + ',' + guide.lon)
    assert.deepEqual(guide.imageCredits.map(item => item.role), ['film', 'location'])
    assert.ok(guide.imageCredits.every(item => item.credit && item.source))
  })
}

test('all three IMDb cutoffs return ranked, paginated scenes and distinct film counts', async t => {
  const client = await connect(t, 'legacy')
  for (const imdbTop of [200, 220, 250]) {
    const ids = new Set()
    const titles = new Set()
    let offset = 0
    let rank = 0
    let page
    do {
      page = await call(client, 'search_scenes', { imdbTop, offset, limit: 25, framesOnly: true })
      assert.ok(page.chart.date && page.chart.source)
      assert.ok(page.scenes.length <= 25 && page.scenes.length > 0)
      for (const scene of page.scenes) {
        assert.ok(scene.imdbRank >= rank && scene.imdbRank <= imdbTop)
        rank = scene.imdbRank
        ids.add(scene.id)
        titles.add(scene.imdb)
      }
      if (page.nextOffset !== null) assert.equal(page.nextOffset, offset + 25)
      offset = page.nextOffset
    } while (offset !== null)
    assert.equal(page.totalScenes, ids.size)
    assert.equal(page.totalFilms, titles.size)
  }
})

test('frame requests paginate separately and expose research links only', async t => {
  const client = await connect(t, 'legacy')
  const known = new Set(catalog.map(s => s.imdb))
  const titles = new Set()
  let offset = 0
  do {
    const page = await call(client, 'search_frame_requests', { offset, limit: 25 })
    assert.ok(page.requests.length <= 25 && page.requests.length > 0)
    for (const row of page.requests) {
      assert.ok(!known.has(row.imdb))
      assert.ok(!titles.has(row.imdb))
      titles.add(row.imdb)
      assert.equal(new URL(row.suggest).pathname, '/SuveenE/movie-scenes-irl/issues/new')
      assert.ok(row.frameGallery || row.trailer)
      assert.ok(!row.guide && !row.maps && !row.id)
    }
    offset = page.nextOffset
  } while (offset !== null)
  assert.deepEqual(titles, new Set(requests.map(r => r.imdb).filter(id => !known.has(id))))
  const chart = await call(client, 'search_frame_requests', { imdbTop: 250, decades: [2000, 2010], limit: 25 })
  assert.ok(chart.requests.length > 0)
  let rank = 0
  for (const row of chart.requests) {
    assert.ok(row.imdbRank > rank && row.imdbRank <= 250)
    rank = row.imdbRank
    assert.ok(row.year >= 2000 && row.year < 2020)
  }
  const first = chart.requests[0]
  const matches = await call(client, 'search_frame_requests', { query: first.film })
  assert.ok(matches.requests.some(row => row.imdb === first.imdb))
})

test('invalid and missing inputs fail without opening paths or fetching URLs', async t => {
  const client = await connect(t, 'legacy')
  for (const args of [{ limit: 26 }, { offset: -1 }, { scores: [6] }, { decades: [1991] }, { imdbTop: 150 }, { url: 'https://example.org' }]) {
    assert.equal((await client.callTool({ name: 'search_scenes', arguments: args })).isError, true)
  }
  for (const args of [{ limit: 26 }, { offset: -1 }, { scores: [1] }, { angles: ['aligned'] }, { decades: [1991] }, { imdbTop: 150 }, { url: 'https://example.org' }]) {
    assert.equal((await client.callTool({ name: 'search_frame_requests', arguments: args })).isError, true)
  }
  for (const id of ['does-not-exist', '../package.json', 'https://example.org']) {
    assert.equal((await client.callTool({ name: 'get_scene', arguments: { id } })).isError, true)
  }
  const empty = await call(client, 'search_scenes', { query: 'unlikely-movie-42abcd' })
  assert.equal(empty.totalScenes, 0)
  assert.equal(empty.nextOffset, null)
})

test('withheld images exclude affected guides, including shared references', () => {
  const film = catalog.find(s => s.still && s.placeView)
  const other = { ...film, id: 'same-photo' }
  const hidden = { ...film, id: 'already-hidden', withheld: ['film'] }
  const lead = { film: film.film, year: film.year, imdb: film.imdb }
  const atlas = createAtlas([film, other, hidden], { [film.id]: ['location'] }, [lead, lead, requests[0], requests[0]])
  assert.deepEqual(atlas.searchFrameRequests({}).requests.map(r => r.imdb), [requests[0].imdb])
  assert.equal(atlas.searchScenes({}).totalScenes, 0)
  for (const item of [film, other, hidden]) assert.equal(atlas.getScene(item.id), undefined)
})

test('the complete catalog omits file names and direct image URLs', () => {
  const atlas = createAtlas(catalog, holds)
  const media = new Set(catalog.flatMap(s => [s.still?.url, s.placeView?.url, s.frame?.file, s.photo?.file]).filter(Boolean))
  for (const scene of catalog) {
    const guide = atlas.getScene(scene.id)
    if (!guide) continue
    JSON.stringify(guide, (_, value) => {
      assert.ok(!media.has(value), scene.id)
      return value
    })
  }
})

test('a Chicago trip can be ordered by ease before paging', async t => {
  const client = await connect(t, 'legacy')
  const all = await call(client, 'search_scenes', {query: 'Chicago'})
  const easiest = await call(client, 'search_scenes', {query: 'Chicago', sort: 'easiest', limit: 3})
  const hardest = await call(client, 'search_scenes', {query: 'Chicago', sort: 'hardest', limit: 3})
  const scores = catalog.filter(s => s.city === 'Chicago' && !s.withheld?.length).map(s => s.ease).sort()
  assert.equal(all.totalScenes, easiest.totalScenes)
  assert.equal(hardest.totalScenes, easiest.totalScenes)
  assert.deepEqual(hardest.scenes.map(s => s.ease), scores.slice(0,3))
  assert.deepEqual(easiest.scenes.map(s => s.ease), scores.reverse().slice(0,3))
})
