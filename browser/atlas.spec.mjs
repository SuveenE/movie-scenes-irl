import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const catalog = JSON.parse(readFileSync('src/catalog/generated.json','utf8'))

test('turn, zoom, open a cluster and follow its first scene', async ({ page }) => {
  await page.goto('/')
  const map = page.locator('canvas')
  await expect(page.locator('.map-pin.selected')).toBeVisible()
  const before = await map.evaluate(c => c.toDataURL())
  const box = await map.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect.poll(() => map.evaluate((c, before) => c.toDataURL() !== before, before)).toBeTruthy()
  await page.getByLabel('Zoom in').click()
  await expect(page.getByLabel('Zoom out')).toBeEnabled()
  await page.getByLabel('Recenter on selected scene').click()
  await page.locator('.map-pin.selected').click()
  await page.getByRole('dialog').getByText('Tears of Steel').click()
  await expect(page).toHaveURL(/#scene\/tears-of-steel$/)
  await page.getByRole('button', { name: 'Check the right edge', exact: true }).click()
  await expect(page.locator('.instructions button').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await page.getByText('Show on globe').click()
  await page.getByLabel('Next scene').click()
  await expect(page.getByRole('heading', {level:1})).toContainText('Crazy Rich Asians')
})

test('search, regional filters and saved scenes survive navigation', async ({page}) => {
  await page.goto('/')
  await page.keyboard.press('/')
  const search = page.getByRole('textbox')
  await search.fill('Amelie Paris')
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('button', { name:'Sri Lanka' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(catalog.filter(s => s.country === 'Sri Lanka').length)
  await page.getByRole('button', { name:'Singapore' }).click()
  await page.getByText('Crazy Rich Asians').click()
  await page.getByLabel('Save scene').click()
  await page.reload()
  await page.getByRole('link', { name:/Saved/ }).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await page.getByText('Crazy Rich Asians').click()
  await page.getByLabel('Remove from saved').click()
  await page.goBack()
  await expect(page.getByRole('listitem')).toHaveCount(0)
})

test('local photo comparison exports only the photo and sends no requests', async ({page}) => {
  await page.goto('/#scene/the-hangover-part-ii')
  await page.getByText('Compare photos').click()
  await expect(page.getByText('Choose photo', { exact:true })).toBeVisible()
  await expect(page.getByText('Use my camera')).toHaveCount(0)
  const requests = []
  page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()) })
  await page.getByLabel('Reference image').setInputFiles('public/frames/tears-of-steel.webp')
  await expect(page.getByRole('dialog').getByRole('img')).toHaveAttribute('alt', /Film frame/)
  await page.getByLabel('Your photo', {exact:true}).setInputFiles('public/places/equals.webp')
  const save = page.getByRole('link', {name:'Save photo'})
  await expect(save).toBeVisible()
  const original = await save.getAttribute('href')
  await page.getByRole('slider').fill('100')
  await expect(save).toHaveAttribute('href', original)
  await page.getByText('Separate views').click()
  await expect(page.getByAltText('Your cropped photo')).toBeVisible()
  const download = page.waitForEvent('download')
  await save.click()
  expect((await download).suggestedFilename()).toBe('movie-scenes-irl.jpg')
  expect(requests).toEqual([])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('camera shuts down after a capture', async ({page}) => {
  await page.goto('/#scene/tears-of-steel')
  await page.getByText('Match the shot').click()
  await page.getByText('Use my camera').click()
  await expect(page.getByText('Take photo')).toBeVisible()
  const stream = await page.locator('video').evaluateHandle(v => v.srcObject)
  await page.getByText('Take photo').click()
  await expect(page.getByText('Save photo')).toBeVisible()
  await expect.poll(() => stream.evaluate(s => s.active)).toBe(false)
})

test('every mobile guide fits, loads its media, and has a working map link', async ({page}) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 360, height: 800 })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/')
  for (const scene of catalog) {
    await page.evaluate(id => { location.hash = 'scene/' + id }, scene.id)
    await expect(page.locator('h1')).toContainText(scene.film)
    await expect(page.getByText('Open in Google Maps')).toHaveAttribute('href', /maps\/search/)
    if (scene.frame || scene.photo) await page.locator('figure img').evaluate(img => img.decode())
    else await expect(page.locator('figure svg.locator')).toBeVisible()
    expect(await page.evaluate(() => document.body.scrollWidth), scene.id).toBe(360)
  }
  expect(errors).toEqual([])
})

test('the contributor form downloads a valid scene and preserves edits', async ({page}) => {
  await page.goto('/')
  await page.getByRole('link', {name:'Add a scene'}).click()
  const values = {
    film: 'Test Film', year: '2009', place: 'Public Square', city: 'Singapore', country: 'Singapore',
    lat: '1.23', lon: '103.8', scene: 'A quiet afternoon', description: 'A fixture for the form.',
    source: 'https://example.org/location',
  }
  for (const [name, value] of Object.entries(values)) await page.locator(`[name="${name}"]`).fill(value)
  await page.getByText('Preview scene').click()
  await page.getByText('Edit details').click()
  await expect(page.getByLabel('Filming location')).toHaveValue(values.place)
  await page.getByText('Preview scene').click()
  const pending = page.waitForEvent('download')
  await page.getByText('Download JSON').click()
  const file = await pending
  expect(file.suggestedFilename()).toBe('test-film-2009-public-square.json')
  const draft = JSON.parse(readFileSync(await file.path(), 'utf8'))
  expect(draft).toMatchObject({...values, year:2009, lat:1.23, lon:103.8, id:'test-film-2009-public-square'})
})

test('a nearby view starts with a personal frame and direct links handle missing IDs', async ({page}) => {
  await page.goto('/#scene/indiana-jones-and-the-temple-of-doom')
  await expect(page.getByText('Area photo')).toBeVisible()
  await page.getByText('Match the shot').click()
  await expect(page.getByText('Choose film frame')).toBeVisible()
  await expect(page.getByText('Use my camera')).toHaveCount(0)
  await page.getByLabel('Close comparison').click()
  await page.goto('/#scene/does-not-exist')
  await expect(page.getByRole('heading', {name:'Scene unavailable'})).toBeVisible()
  await page.getByText('Browse the index').click()
  await expect(page.getByRole('listitem')).toHaveCount(catalog.length)
})

test('globe and menu stay inside a small phone screen for every film', async ({page}) => {
  test.setTimeout(90_000)
  await page.setViewportSize({width:320, height:640})
  await page.goto('/')
  for (const scene of catalog) {
    await page.evaluate(id => { location.hash = 'globe/' + id }, scene.id)
    await expect(page.locator('h1')).toContainText(scene.film)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), scene.id).toBe(320)
  }
})
