import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'

const origin = process.env.ATLAS_PREVIEW || 'http://127.0.0.1:4173/'
const shots = [
  ['globe', '#globe/tears-of-steel', 1440, 900],
  ['amsterdam', '#scene/tears-of-steel', 1360, 920],
  ['globe-mobile', '#globe/tears-of-steel', 390, 884],
  ['sri-lanka', '#index?q=Kandy', 390, 884],
  ['amsterdam-mobile', '#scene/tears-of-steel', 390, 884],
]

const browser = await chromium.launch()
try {
  for (const [file, route, width, height] of shots) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: width < 600 ? 2 : 1 })
    const photos = new Set()
    page.on('request', request => {
      if (request.resourceType() === 'image') photos.add(request.url())
    })
    await page.goto(new URL(route, origin).href)
    await page.waitForSelector('h1')
    const kandy = file === 'sri-lanka'
    const expected = kandy
      ? ['/places/the-second-jungle-book.webp', '/places/indiana-jones-and-the-temple-of-doom.webp']
      : ['/frames/tears-of-steel.webp', '/places/tears-of-steel.webp']
    if (kandy) {
      await page.locator('.city-results img').nth(1).waitFor()
    } else {
      await page.locator('canvas.on-screen[data-ready]').waitFor()
      await page.locator('img[src="/places/tears-of-steel.webp"]').waitFor()
    }
    await page.evaluate(async () => {
      document.activeElement?.blur()
      await Promise.all([document.fonts.ready, ...Array.from(document.images, image => image.decode())])
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    assert.deepEqual(photos, new Set(expected.map(path => new URL(path, origin).href)), `Review the photos and credits for ${file}`)
    await page.screenshot({ path: `docs/screenshots/${file}.png`, fullPage: width > 600, animations: 'disabled' })
    await page.close()
  }
} finally {
  await browser.close()
}
