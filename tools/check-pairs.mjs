import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'

const scenes = JSON.parse(readFileSync('src/catalog/generated.json', 'utf8'))
const base = process.env.ATLAS_PREVIEW || 'http://127.0.0.1:4173/'
const browser = await chromium.launch()
const failures = []
const queue = [...scenes]

async function visit(page, scene) {
  await page.goto(new URL('#scene/' + scene.id, base).href, {waitUntil: 'domcontentloaded'})
  await page.getByRole('heading', {level: 1}).filter({hasText: scene.film}).waitFor()
  const film = scene.frame ? '/frames/' + scene.frame.file : scene.still?.url
  const photo = scene.photo ? '/places/' + scene.photo.file : scene.placeView?.url
  if (!film || !photo || film === photo) throw new Error('Expected two distinct image references')
  for (const [selector, expected] of [['img.on-screen', film], ['img.in-person', photo]]) {
    const image = page.locator(selector)
    try {
      await image.waitFor({timeout: 4000})
      if (await image.getAttribute('src') !== expected) throw new Error('Loaded the wrong reference')
      await image.evaluate(img => img.decode(), null, {timeout: 16000})
      const [w, h] = await image.evaluate(img => [img.naturalWidth, img.naturalHeight])
      if (w < 120 || h < 60) throw new Error(`Unexpected dimensions ${w}×${h}`)
    } catch (error) {
      failures.push([scene.id, selector, error.message.split('\n')[0]])
    }
  }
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
