import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { writeWebCatalog } from './web-catalog.mjs'
import { publicationCatalog } from './publication.mjs'
import { applyHolds } from './holds.mjs'
import { checkCommentary } from './editorial.mjs'
import { angleReviews, setupNotes, easeRatings, photoSchema, catalogEntrySchema, withRemoteImages } from '../src/catalog/schema.ts'

const seen = new Set()
const films = new Map()
const photos = new Map()
for (const manifest of readdirSync('data-credits').filter(f => f.endsWith('.json'))) {
  const records = JSON.parse(readFileSync(join('data-credits', manifest), 'utf8'))
  for (const [id, credit] of Object.entries(records)) {
    const photo = photoSchema.parse(credit)
    if (photos.has(id) || photo.file !== id + '.webp') throw new Error(`${manifest}: check photo ID ${id}`)
    const bytes = readFileSync(join('public/places', photo.file))
    if (bytes.toString('ascii', 8, 12) !== 'WEBP') throw new Error(`${id}: expected WebP`)
    photos.set(id, photo)
  }
}
for (const file of readdirSync('public/places')) {
  if (!photos.has(basename(file, '.webp')) && !file.startsWith('.')) throw new Error(`${file}: missing photo credit`)
}
const files = readdirSync('data', { recursive: true }).filter(name => name.endsWith('.json')).sort()
if (!files.length) throw new Error('No film locations in data/')
const entries = files.map(file => {
  const result = catalogEntrySchema.safeParse(JSON.parse(readFileSync(join('data', file), 'utf8')))
  if (!result.success) throw new Error(`${file}: ${result.error.message}`)
  const entry = result.data
  if (basename(file, '.json') !== entry.id || seen.has(entry.id)) {
    throw new Error(`${file}: the ID must be unique and match the filename`)
  }
  seen.add(entry.id)
  if (entry.imdb) {
    const previous = films.get(entry.imdb)
    if (previous && (previous.film !== entry.film || previous.year !== entry.year)) {
      throw new Error(`${file}: film title or year disagrees with ${previous.id} for ${entry.imdb}`)
    }
    films.set(entry.imdb, entry)
  }
  if (entry.frame) {
    const bytes = readFileSync(join('public/frames', entry.frame.file))
    const digest = createHash('sha256').update(bytes).digest('hex')
    if (digest !== entry.frame.sha256) throw new Error(`${file}: check the frame rights and checksum`)
  }
  if (photos.has(entry.id)) return { ...entry, photo: photos.get(entry.id) }
  return entry
})
for (const id of photos.keys()) if (!seen.has(id)) throw new Error(`Unknown scene for photo ${id}`)
const readManifest = file => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
const localFrames = new Set(entries.filter(s => s.frame).map(s => s.frame.file))
for (const file of readdirSync('public/frames')) {
  if (!file.endsWith('.txt') && !file.startsWith('.') && !localFrames.has(file)) {
    throw new Error(file + ': unreferenced file in public/frames')
  }
}
const angles = angleReviews.parse(readManifest('data-angles.json'))
for (const id of Object.keys(angles)) {
  if (!seen.has(id)) throw new Error(`Unknown scene angle for ${id}`)
}
const setups = setupNotes.parse(readManifest('data-framing.json'))
for (const id of Object.keys(setups)) {
  if (!seen.has(id)) throw new Error(`Unknown scene for setup: ${id}`)
}
const ratings = easeRatings.parse(readManifest('data-ease.json'))
for (const id of Object.keys(ratings)) {
  if (!seen.has(id)) throw new Error(`Unknown scene rating for ${id}`)
}
for (const entry of entries) {
  if (entry.ease && ratings[entry.id]) throw new Error(`Duplicate ease rating for ${entry.id}`)
  if (entry.angle && angles[entry.id]) throw new Error(`Duplicate photo angle for ${entry.id}`)
  if (setups[entry.id]) entry.setup = setups[entry.id]
  entry.angle ??= angles[entry.id]
  entry.ease ??= ratings[entry.id]
  if (!entry.ease) throw new Error(`Add an ease rating from 1 to 5 to ${entry.id}`)
}
const joined = withRemoteImages(entries, readManifest('data-stills.json'), readManifest('data-views.json'))
checkCommentary(joined)
const catalog = publicationCatalog(applyHolds(joined, JSON.parse(readFileSync('data-holds.json', 'utf8'))))
const distinct = key => new Set(catalog.map(key)).size
const frames = catalog.filter(s => s.frame || s.still?.kind === 'frame').length
const stills = catalog.filter(s => s.still?.kind === 'still').length
writeWebCatalog(catalog, JSON.parse(readFileSync('src/catalog/featured.json', 'utf8')))
writeFileSync('src/catalog/generated.json', JSON.stringify(catalog))
if (!process.argv.includes('--quiet')) console.log(`${catalog.length} scenes, ${distinct(s => s.film.toLowerCase() + '|' + s.year)} films, ${distinct(s => s.country)} countries, ${catalog.filter(s => s.analysis && s.credits).length} with commentary and credits, ${frames} frames, ${stills} unconfirmed stills, ${photos.size} local photos, ${catalog.filter(s => s.placeView).length} remote views, ${catalog.filter(s => s.shot).length} scene links, ${catalog.filter(s => s.frame?.time || s.cue).length} with timings`)
