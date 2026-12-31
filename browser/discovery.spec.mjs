import { test, expect } from '@playwright/test'
import index from '../src/catalog/web.generated/index.json' with { type: 'json' }

test.beforeEach(async ({page}) => {
  await page.route(/^https:/, route => route.abort())
})

test('find a city from the globe and share only quick picks', async ({page}) => {
  await page.setViewportSize({width: 320, height: 720})
  await page.goto('/')
  await page.getByRole('link', {name: 'Find a city'}).click()
  await page.getByRole('textbox').fill('Chicago')
  const picks = page.getByRole('button', {name: 'Quick picks'})
  await picks.click()
  await expect(page).toHaveURL(/q=Chicago&quick=1/)
  await page.reload()
  await expect(picks).toHaveAttribute('aria-pressed', 'true')
  const rows = page.locator('.city-results li')
  const eligible = index.listings.filter(s => s.city === 'Chicago' && s.quick)
  await expect(rows).toHaveCount(eligible.length)
  await expect(rows.first()).toContainText('The Rookery Building')
  await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320)
  await page.getByRole('button', {name: 'All scenes'}).click()
  await expect(rows.first()).toContainText('The Joker waits')
})

test('nearby is opt-in, local, ordered by distance and adjustable', async ({page}) => {
  await page.setViewportSize({width: 320, height: 720})
  await page.addInitScript(() => {
    window.requests = 0
    Object.defineProperty(navigator, 'geolocation', {value: {getCurrentPosition(success) {
      window.requests++
      success({coords: {latitude: 41.8768325, longitude: -87.6351843}})
    }}})
  })
  await page.goto('/#index')
  const near = page.getByRole('button', {name: 'Near me'})
  await expect(near).toBeVisible()
  expect(await page.evaluate(() => window.requests)).toBe(0)
  await near.click()
  const rows = page.locator('.city-results li')
  await expect(rows.first()).toContainText('The Joker waits')
  await expect(rows.first()).toContainText('0.0 km')
  const five = await rows.count()
  const close = page.getByRole('button', {name: '1 km', exact: true})
  await close.click()
  expect(await rows.count()).toBeLessThan(five)
  const km = await rows.locator('b').evaluateAll(nodes => nodes.map(n => parseFloat(n.textContent)))
  expect(km).toEqual(km.toSorted((a,b) => a-b))
  expect(km.at(-1)).toBeLessThanOrEqual(1)
  await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320)
  await rows.first().getByRole('link').click()
  await expect(page).toHaveURL(/#scene\//)
  await page.goBack()
  await expect(close).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => window.requests)).toBe(1)
  const stored = await page.evaluate(() => JSON.stringify([location.href, localStorage, sessionStorage, history.state]))
  expect(stored).not.toMatch(/41\.8768|-87\.6351/)
  await near.click()
  await expect(page.locator('h1')).toContainText('Explore')
})

test('location denial still allows searching by city', async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', {value: {getCurrentPosition(_, fail) { fail({code: 1}) }}})
  })
  await page.goto('/#index')
  await page.getByRole('button', {name: 'Near me'}).click()
  await expect(page.getByRole('status')).toContainText('Search a city')
  await page.getByRole('textbox').fill('Chicago')
  await expect(page.locator('.city-results li').first()).toContainText('The Joker waits')
})

test('Back restores a deep city result, including keyboard focus and scroll position', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844})
  await page.addInitScript(() => { window.IntersectionObserver = undefined })
  await page.goto('/#index?q=Los+Angeles')
  const more = page.getByRole('button', {name: 'Show more results'})
  const links = page.locator('.city-results li a')
  const firstBatch = await links.count()
  await more.press('Enter')
  const link = links.nth(firstBatch + 2)
  await link.evaluate(element => element.scrollIntoView({block: 'center'}))
  const offset = async () => (await link.boundingBox()).y
  const initial = await offset()
  await link.click()
  await expect(page).toHaveURL(/#scene\//)
  await page.goBack()
  await expect(link).toBeFocused()
  await expect.poll(async () => Math.abs(await offset() - initial)).toBeLessThan(2)
})
