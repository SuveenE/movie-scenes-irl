import { readFileSync } from 'node:fs'

const file = process.argv[2]
if (!file) throw new Error('Provide a local text file of IMDb title IDs, one per line.')
const ids = readFileSync(file, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
if (!ids.length || ids.some(id => !/^tt\d+$/.test(id))) throw new Error('Expected one IMDb title ID per line.')
const requested = new Set(ids)
const scenes = JSON.parse(readFileSync('src/catalog/generated.json', 'utf8'))
const available = new Set(scenes.filter(s => s.frame || s.still?.kind === 'frame').map(s => s.imdb).filter(Boolean))
const missing = [...requested].filter(id => !available.has(id))
console.log(`${requested.size - missing.length} of ${requested.size} titles have frames`)
if (missing.length) console.log(missing.join('\n'))
