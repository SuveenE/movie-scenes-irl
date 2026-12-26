import { chromium } from '@playwright/test'

const origin = process.env.ATLAS_PREVIEW || 'http://127.0.0.1:4173/'
const shots = [
  ['globe', '#globe/tears-of-steel', 1440, 900],
  ['amsterdam', '#scene/tears-of-steel', 1360, 920],
  ['globe-mobile', '#globe/tears-of-steel', 390, 884],
  ['sri-lanka', '#index?q=Sri+Lanka', 390, 884],
  ['amsterdam-mobile', '#scene/tears-of-steel', 390, 884],
]

const browser = await chromium.launch()
try {
  for (const [file, route, width, height] of shots) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: width < 600 ? 2 : 1 })
    await page.goto(new URL(route, origin).href)
    await page.waitForSelector('h1')
    if (route.startsWith('#globe/')) {
      await page.locator('.mat .on-screen[width="360"]').waitFor()
      await page.locator('.mat img.location-photo').waitFor()
    }
    if (route.startsWith('#scene/')) await page.locator('.pair-film[aria-busy=false]').waitFor()
    await page.evaluate(async () => {
      document.activeElement?.blur()
      await Promise.all([document.fonts.ready, ...Array.from(document.images, image => image.decode())])
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    await page.screenshot({ path: `docs/screenshots/${file}.png`, fullPage: width > 600, animations: 'disabled' })
    await page.close()
  }
} finally {
  await browser.close()
}
