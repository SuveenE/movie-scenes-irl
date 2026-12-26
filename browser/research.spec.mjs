import { expect, test } from '@playwright/test'
import requests from '../research/films.json' with { type: 'json' }
import { findRequests } from '../src/catalog/research.ts'

test('carry IMDb and decade choices into missing frames, then open a prefilled suggestion', async ({page}) => {
  await page.setViewportSize({width: 320, height: 760})
  await page.route(/^https:/, route => route.abort())
  await page.goto('/#explore?imdb=250&decade=1990&decade=2010&ease=5&angle=aligned')
  await page.getByRole('link', {name:'Missing frames'}).click()
  await expect(page.getByRole('heading', {level: 1})).toContainText('Missing frames')
  await expect(page.getByRole('button', {name:/^Release decade/})).toHaveText('2 decades')
  await expect(page.getByRole('button', {name:/^Ease of recreation/})).toHaveCount(0)
  await expect(page.getByRole('listitem')).toHaveCount(findRequests(requests, '', [1990, 2010], 250).length)
  await page.getByRole('button', {name: /^IMDb chart/}).click()
  await page.getByRole('button', {name:'Top 200', exact: true}).click()
  await page.getByRole('textbox').fill('Dangal')
  await page.reload()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('link', {name:'View gallery'})).toHaveAttribute('href', 'https://genery.io/title/dangal-2016')
  const form = new URL(await page.getByRole('link', {name:'Suggest a frame'}).getAttribute('href'))
  expect(form.searchParams.get('film')).toBe('Dangal (2016)')
  expect(form.searchParams.get('evidence')).toContain('https://metatake.net/film/locations/dangal-2016')
  await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320)
  await page.getByRole('link', {name:'All scenes'}).click()
  await expect(page.getByRole('button', {name:/^IMDb chart/})).toHaveText('Top 200')
  await expect(page.getByRole('link', {name:'Check missing frames'})).toBeVisible()
})

test('browse more requests and reset a search with no matches', async ({page}) => {
  await page.goto('/#index?missing=1')
  await expect(page.getByRole('listitem')).toHaveCount(40)
  await page.getByRole('button', {name:'Show 40 more films'}).click()
  await expect(page.getByRole('listitem')).toHaveCount(80)
  await page.getByRole('textbox').fill('NoMatchXYZ')
  await page.getByRole('button', {name:'Show all requests'}).click()
  await expect(page.getByRole('listitem')).toHaveCount(40)
})
