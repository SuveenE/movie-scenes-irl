import { test, expect } from '@playwright/test'
import catalog from '../src/catalog/generated.json' with { type: 'json' }

test.beforeEach(async ({page}) => {
  await page.route(/^https:/, route => route.abort())
})

test('order a country by ease without losing any scenes or the search', async ({page}) => {
  await page.setViewportSize({width:320, height:720})
  await page.goto('/#index?q=Sri+Lanka')
  const rows = page.locator('main li a[href^="#scene/"]')
  const ids = () => rows.evaluateAll(items => items.map(a => a.hash.slice(7)))
  const initial = await ids()
  const ratings = new Map(catalog.map(s => [s.id, s.ease]))
  const scores = async () => (await ids()).map(id => ratings.get(id))
  await expect(rows).toHaveCount(catalog.filter(s => s.country === 'Sri Lanka').length)
  const sorted = (await scores()).sort((a, b) => b - a)
  const choose = async name => {
    await page.getByRole('button', {name:/^Sort by/}).click()
    await page.getByRole('button', {name, exact:true}).click()
  }
  await choose('Easiest first')
  await expect(page).toHaveURL(/sort=easiest/)
  await page.reload()
  expect(await scores()).toEqual(sorted)
  await choose('Hardest first')
  expect(await scores()).toEqual(sorted.reverse())
  expect((await ids()).sort()).toEqual([...initial].sort())
  await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320)
  await choose('Default order')
  expect(await ids()).toEqual(initial)
  await expect(page.getByRole('textbox')).toHaveValue('Sri Lanka')
})

test('sort city groups and each film’s other stops with IMDb active', async ({page}) => {
  await page.goto('/#explore?q=Chicago&sort=hardest&imdb=250')
  const groups = await page.locator('.city-results li').evaluateAll(rows =>
    rows.map(row => Array.from(row.querySelectorAll('.ease'), label => Number(label.textContent.match(/(\d)\/5/)[1]))))
  expect(groups.length).toBeGreaterThan(1)
  expect(groups.some(list => list.length > 1)).toBeTruthy()
  for (const scores of [...groups, groups.map(g => g[0])]) expect(scores).toEqual([...scores].sort())
  await page.getByRole('button',{name:'Clear filters'}).click()
  await expect(page.getByRole('textbox')).toHaveValue('Chicago')
  await expect(page.getByRole('button', {name:/^Sort by/})).toHaveText('Default order')
})
