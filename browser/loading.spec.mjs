import { test, expect } from '@playwright/test'

const pageScript = /\/scenes-\d+-[a-z0-9]+\.js$/
const hitman = '#scene/hitman-agent-47'

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, route => route.fulfill({ path: 'public/places/rocky-1976.webp' }))
})

test('the globe starts small and a guide already opened on the globe needs no second download', async ({ page }) => {
  const scripts = []
  page.on('request', request => {
    if (request.resourceType() === 'script') scripts.push(request.url())
  })
  await page.goto('/#globe/tears-of-steel')
  await expect(page.locator('.mat canvas[data-ready]')).toBeVisible()
  expect(scripts).toHaveLength(1)
  const bytes = await page.evaluate(() => performance.getEntriesByType('resource')
    .find(entry => entry.initiatorType === 'script').decodedBodySize)
  expect(bytes).toBeGreaterThan(0)
  expect(bytes).toBeLessThan(1_500_000)
  await page.goto('/#globe/hitman-agent-47')
  await expect(page.locator('.peek h1')).toContainText('Hitman')
  await expect(page.locator('.peek p')).toContainText('Katia')
  await page.getByRole('link', { name: 'View scene', exact: true }).click()
  await expect(page.locator('.guide h1')).toContainText('Hitman')
  expect(scripts.filter(url => pageScript.test(url))).toHaveLength(1)
})

test('a slow guide cannot replace the current film or move the navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let release
  const hold = new Promise(resolve => { release = resolve })
  await page.route(pageScript, async route => {
    await hold
    await route.continue()
  })
  await page.goto('/#globe/tears-of-steel')
  await page.evaluate(() => document.fonts.ready)
  const next = page.getByLabel('Next scene')
  const anchor = await next.boundingBox()
  const loaded = page.waitForResponse(pageScript)
  await page.evaluate(() => { location.hash = '#globe/hitman-agent-47' })
  await expect(page.locator('.loading-pair')).toBeVisible()
  expect(await next.boundingBox()).toEqual(anchor)
  await page.evaluate(() => { location.hash = '#globe/tears-of-steel' })
  await expect(page.locator('.mat canvas[data-ready]')).toBeVisible()
  release()
  await (await loaded).finished()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await expect(page.locator('.peek h1')).toContainText('Tears of Steel')
  expect(await next.boundingBox()).toEqual(anchor)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('a missing script leaves navigation and a working reload action', async ({ page }) => {
  await page.route(pageScript, route => route.abort(), { times: 1 })
  await page.goto('/' + hitman)
  await expect(page.getByRole('link', { name: 'Explore', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Reload page' }).click()
  await expect(page.locator('.guide h1')).toContainText('Hitman')
})
