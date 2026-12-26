import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'

const scenes = JSON.parse(readFileSync('src/catalog/generated.json', 'utf8'))
const base = process.env.ATLAS_PREVIEW || 'http://127.0.0.1:4173/'
const browser = await chromium.launch()
const failures = []
const queue = [...scenes]

async function visit(page, scene) {
  const requests = new Set()
  const record = request => requests.add(request.url().split('#')[0])
  page.on('request', record)
  try {
    await loadGuide(page, scene, requests)
  } finally {
    page.off('request', record)
  }
}

async function loadGuide(page, scene, requests) {
  await page.goto(new URL('#scene/' + scene.id, base).href, {waitUntil: 'domcontentloaded'})
  await page.getByRole('heading', {level: 1}).filter({hasText: scene.film}).waitFor()
  const film = scene.frame ? '/frames/' + scene.frame.file : scene.still?.url
  const photo = scene.photo ? '/places/' + scene.photo.file : scene.placeView?.url
  if (!film || !photo || film === photo) throw new Error('Expected two distinct image references')
  const reference = page.locator('.pair-film[aria-busy=false] canvas.on-screen')
  await reference.waitFor()
  if (await page.locator('.reading p').textContent() !== scene.analysis) throw new Error('Wrong shot analysis')
  const [w, h] = await reference.evaluate(canvas => [canvas.width, canvas.height])
  if (w < 120 || w > 720 || h < 60) throw new Error(`Unexpected reference size ${w}×${h}`)
  const source = new URL(film, base).href.split('#')[0]
  if (!requests.has(source)) throw new Error('Missing request for the credited film image')
  if (await page.locator('a').evaluateAll((links, url) => links.some(a => a.href === url), source)) {
    throw new Error('Direct link to the film image')
  }
  const location = page.locator('img.in-person')
  if (await location.getAttribute('src') !== photo) throw new Error('Wrong location image')
  await location.evaluate(img => img.decode())
  const valid = await location.evaluate(img => img.naturalWidth >= 120 && img.naturalHeight >= 60)
  if (!valid) throw new Error('Unexpected location photo dimensions')
}

async function check() {
  const page = await browser.newPage()
  page.setDefaultTimeout(18000)
  while (queue.length) {
    const scene = queue.shift()
    try { await visit(page, scene) }
    catch (error) { failures.push([scene.id, 'page', error.message.split('\n')[0]]) }
  }
}

try {
  await Promise.all([check(), check(), check()])
} finally {
  await browser.close()
}
for (const failure of failures) console.error(failure.join('  '))
console.log(`${scenes.length - new Set(failures.map(f => f[0])).size}/${scenes.length} guides loaded both images`)
const frames = scenes.filter(s => s.frame || s.still?.kind === 'frame')
const stills = scenes.filter(s => s.still?.kind === 'still')
console.log(`${frames.length} frame references, ${stills.length} film stills`)
if (process.argv.includes('--list-stills')) {
  for (const scene of stills) console.log(scene.id, scene.still.source)
}
if (failures.length) process.exitCode = 1
