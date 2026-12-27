import { readFileSync } from 'node:fs'
import { inventory, summarize } from './rights.mjs'

const scenes = JSON.parse(readFileSync('src/catalog/generated.json', 'utf8'))
const rows = inventory(scenes)
console.log(process.argv.includes('--json') ? JSON.stringify(rows, null, 2) : summarize(rows))
if (rows.some(row => ['missing', 'photo review', 'commentary review'].includes(row.status))) process.exitCode = 1
