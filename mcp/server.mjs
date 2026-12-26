import { readFileSync } from 'node:fs'
import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod'
import { chartLimits, easeOrders } from '../src/catalog/filters.ts'
import { createAtlas } from './atlas.mjs'
import info from './package.json' with { type: 'json' }
import requests from '../research/films.json' with { type: 'json' }
import holds from '../data-holds.json' with { type: 'json' }

const catalogFile = new URL('../src/catalog/generated.json', import.meta.url)
let catalog
try {
  catalog = JSON.parse(readFileSync(catalogFile, 'utf8'))
} catch {
  console.error('Could not read the catalog. Run npm run catalog in the repository root, then restart the server.')
  process.exit(1)
}
const { searchScenes, getScene, searchFrameRequests } = createAtlas(catalog, holds, requests)
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const searchInput = z.strictObject({
  query: z.string().trim().max(200).optional().describe('City, film, location, year or franchise. Try Batman Chicago.'),
  imdbTop: z.literal(chartLimits).optional().describe('Maximum rank in the dated IMDb chart snapshot.'),
  decades: z.array(z.int().min(1880).max(2100).multipleOf(10)).max(23).optional().describe('Decade start years, for example [1990, 2000].'),
  sort: z.enum(easeOrders).optional().describe('Order by ease of recreation. Keeps all scores in the results.'),
  scores: z.array(z.int().min(1).max(5)).max(5).optional().describe('Ease of recreation. 5 is easiest.'),
  angles: z.array(z.enum(['aligned', 'similar', 'different', 'context'])).max(4).optional()
    .describe('How the location photo matches the frame. Context shows the location only.'),
  framesOnly: z.boolean().optional().describe('Require a confirmed film frame.'),
  offset: z.int().nonnegative().optional().describe('Start at 0 or pass nextOffset from the previous page.'),
  limit: z.int().min(1).max(25).optional().describe('Results per page. Defaults to 10.'),
})

const requestInput = searchInput.pick({ imdbTop: true, decades: true, limit: true, offset: true }).extend({
  query: z.string().trim().max(200).optional().describe('Film, year, IMDb title ID or candidate location.'),
})

function result(data) {
  return { structuredContent: data, content: [{ type: 'text', text: JSON.stringify(data) }] }
}

serveStdio(() => {
  const server = new McpServer({ name: info.name, version: info.version })
  server.registerTool('search_scenes', {
    title: 'Search filming locations',
    description: 'Find movie scenes by title or filming location. Match any value within a filter and all filters together. Use each result ID with get_scene.',
    annotations, inputSchema: searchInput,
  }, args => result(searchScenes(args)))
  server.registerTool('get_scene', {
    title: 'Get a scene guide',
    description: 'Look up one scene by ID for camera directions, access cautions, location, map, sources and credits. The pin is approximate. Check access rules before a visit.',
    annotations,
    inputSchema: z.strictObject({ id: z.string().max(160).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/) }),
  }, ({ id }) => {
    const scene = getScene(id)
    return scene ? result(scene) : {
      isError: true,
      content: [{ type: 'text', text: 'Scene unavailable. Use an ID returned by search_scenes.' }],
    }
  })
  server.registerTool('search_frame_requests', {
    title: 'Find films missing a verified comparison',
    description: 'Find research leads for films without guides. Returns gallery or trailer links and possible locations. Use search_scenes for trip planning.',
    annotations, inputSchema: requestInput,
  }, args => result(searchFrameRequests(args)))
  return server
})
