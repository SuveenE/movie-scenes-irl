import { isPanelPair } from '../src/catalog/schema.ts'
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'

const catalog = JSON.parse(readFileSync('src/catalog/generated.json', 'utf8'))
const only = new Set(process.argv.slice(2).filter(arg => !arg.startsWith('--')))
const scenes = only.size ? catalog.filter(scene => only.has(scene.id)) : catalog
if (only.size && scenes.length !== only.size) throw new Error('Unknown scene ID in requested checks')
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
  if (film && film === photo && !isPanelPair(scene)) throw new Error('Expected two distinct image references')
  if (scene.sourceOnly?.film) {
    const link = await page.locator('.pair-film .absent a').getAttribute('href')
    if (link !== scene.sourceOnly.film.source || film) throw new Error('Wrong external film source')
  } else if (scene.withheld?.includes('film')) {
    await page.getByText('Film image withheld.').waitFor()
    if (film || await page.locator('.pair-film canvas').count()) throw new Error('Film hold failed')
  } else if (film) await checkFilm(page, scene, film, requests)
  else throw new Error('Missing film reference')
  if (scene.sourceOnly?.location) {
    await page.locator('.pair-place .locator').waitFor()
    const link = await page.locator('.pair-place figcaption a').getAttribute('href')
    if (link !== scene.sourceOnly.location.source || photo) throw new Error('Wrong external photo source')
  } else if (scene.withheld?.includes('location')) {
    await page.locator('.pair-place .locator').waitFor()
    if (photo || await page.locator('.in-person').count()) throw new Error('Location hold failed')
  } else if (isPanelPair(scene)) {
    const view = page.locator('canvas.in-person[data-ready]')
    await view.waitFor()
    const [w, h] = await view.evaluate(c => [c.width, c.height])
    if (w < 120 || h < 60) throw new Error('Unexpected comparison panel dimensions')
  } else if (photo) await checkPhoto(page, photo)
  else throw new Error('Missing location photo')
}

async function checkFilm(page, scene, film, requests) {
  const reference = page.locator('.pair-film[aria-busy=false] canvas.on-screen')
  await page.locator('.pair-film[aria-busy=false]').waitFor()
  if (!await reference.count()) throw new Error('Film image unavailable')
  if (await page.locator('.reading p').textContent() !== scene.analysis) throw new Error('Wrong shot analysis')
  const [w, h] = await reference.evaluate(canvas => [canvas.width, canvas.height])
  if (w < 120 || w > 720 || h < 60) throw new Error(`Unexpected reference size ${w}×${h}`)
  const source = new URL(film, base).href.split('#')[0]
  if (!requests.has(source)) throw new Error('Missing request for the credited film image')
  if (await page.locator('a').evaluateAll((links, url) => links.some(a => a.href === url), source)) {
    throw new Error('Direct link to the film image')
  }
}

async function checkPhoto(page, photo) {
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
    catch (error) {
      const detail = [scene.id, 'page', error.message.split('\n')[0]]
      failures.push(detail)
      console.error(detail.join('  '))
    }
  }
}

try {
  await Promise.all(Array.from({length: Math.min(5, scenes.length)}, check))
} finally {
  await browser.close()
}
const passed = scenes.filter(s => !failures.some(([id]) => id === s.id))
const pair = s => !s.withheld && !s.sourceOnly
console.log(`${passed.filter(pair).length}/${scenes.filter(pair).length} guides loaded both images, ${passed.filter(s => s.sourceOnly).length} source links checked, ${passed.filter(s => s.withheld).length} holds verified`)
const frames = scenes.filter(s => s.frame || s.still?.kind === 'frame')
const stills = scenes.filter(s => s.still?.kind === 'still')
console.log(`${frames.length} frame references, ${stills.length} film stills`)
if (process.argv.includes('--list-stills')) {
  for (const scene of stills) console.log(scene.id, scene.still.source)
}
if (failures.length) process.exitCode = 1
