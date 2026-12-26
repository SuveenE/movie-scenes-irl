import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { sceneSchema } from '../src/catalog/schema.ts'

const seen = new Set()
const files = readdirSync('data', { recursive: true }).filter(name => name.endsWith('.json')).sort()
if (!files.length) throw new Error('No film locations in data/')
const catalog = files.map(file => {
  const result = sceneSchema.safeParse(JSON.parse(readFileSync(join('data', file), 'utf8')))
  if (!result.success) throw new Error(`${file}: ${result.error.message}`)
  const entry = result.data
  if (basename(file, '.json') !== entry.id || seen.has(entry.id)) {
    throw new Error(`${file}: the ID must be unique and match the filename`)
  }
  seen.add(entry.id)
  if (entry.frame) {
    const bytes = readFileSync(join('public/frames', entry.frame.file))
    const digest = createHash('sha256').update(bytes).digest('hex')
    if (digest !== entry.frame.sha256) throw new Error(`${file}: check the frame rights and checksum`)
  }
  return entry
})
const distinct = key => new Set(catalog.map(key)).size
writeFileSync('src/catalog/generated.json', JSON.stringify(catalog))
console.log(`${catalog.length} scenes, ${distinct(s => s.film + s.year)} films, ${distinct(s => s.country)} countries, ${catalog.filter(s => s.frame).length} with frames`)
