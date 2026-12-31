import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const franklin = 'the-dark-knight-2008-franklin'

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, route => route.request().resourceType() === 'image'
    ? route.fulfill({ path: 'public/places/rocky-1976.webp' }) : route.abort())
})

test('handoff guides the photographer without starting the camera and preserves cues through capture', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    const media = navigator.mediaDevices
    const request = media.getUserMedia.bind(media)
    window.cameraRequests = 0
    media.getUserMedia = options => { window.cameraRequests++; return request(options) }
  })
  await page.goto('/#scene/' + franklin)
  const launch = page.getByRole('button', { name: 'Pass the phone' })
  await launch.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(/southwest corner/)).toBeInViewport()
  await expect(dialog.getByText(/curb ramp/)).toBeVisible()
  const next = dialog.getByRole('button', { name: 'Next cue' })
  await next.click()
  await expect(dialog.getByText(/southwest corner/)).toHaveCount(0)
  await expect(dialog.getByText(/For your friend/)).toBeInViewport()
  expect(await page.evaluate(() => window.cameraRequests)).toBe(0)
  await dialog.getByRole('button', { name: 'Use my camera' }).click()
  const take = dialog.getByRole('button', { name: 'Take photo' })
  await expect(take).toBeInViewport()
  await next.click()
  await expect(dialog.getByText(/Before you shoot/)).toBeInViewport()
  await expect(dialog.getByRole('slider')).toBeVisible()
  await take.click()
  const download = page.waitForEvent('download')
  await dialog.getByRole('link', { name: 'Save photo' }).click()
  expect((await download).suggestedFilename()).toBe('movie-scenes-irl.jpg')
  const mark = dialog.getByRole('button', { name: 'Mark as recreated' })
  await expect(mark).toHaveAttribute('aria-pressed', 'false')
  await mark.click()
  await dialog.getByRole('button', { name: 'Retake' }).click()
  await expect(take).toBeVisible()
  await expect(dialog.getByText(/Before you shoot/)).toBeVisible()
  const stream = await dialog.locator('video').evaluateHandle(video => video.srcObject)
  await page.keyboard.press('Escape')
  await expect.poll(() => stream.evaluate(media => media.active)).toBe(false)
  await expect(launch).toBeFocused()
  await expect(page.getByRole('button', { name: 'Recreated' })).toHaveAttribute('aria-pressed', 'true')
})

test('handoff fits small screens and uses guide steps outside Chicago', async ({ page }) => {
  await page.goto('/#scene/tears-of-steel')
  await page.getByRole('button', { name: 'Pass the phone' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(/For the photographer/)).toBeVisible()
  for (const [width, height] of [[320, 568], [844, 390], [1280, 800]]) {
    await page.setViewportSize({ width, height })
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    await expect(dialog.locator('canvas')).toBeInViewport()
    await expect(dialog.getByText('Next cue')).toBeInViewport()
  }
})

test('handoff and matching both respect restricted references', async ({ page }) => {
  await page.goto('/#scene/the-hangover-part-ii')
  await expect(page.locator('.pair-film[aria-busy=false]')).toBeVisible()
  await expect(page.getByRole('button', { name: /Pass the phone|Match the shot/ })).toHaveCount(0)
})

test('community drafts contain only the opted-in public contribution', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#scene/rocky-1976')
  await page.getByRole('button', { name: 'Community' }).click()
  const community = page.getByRole('region', { name: 'Community' })
  await expect(community.getByRole('link', { name: 'Fans at this location' })).toBeVisible()
  const correction = community.getByRole('checkbox')
  await expect(correction).toHaveCount(0)
  await community.getByLabel('Public recreation link').fill('https://example.org/my-photo')
  const draft = async () => community.locator('form').evaluate(form => Object.fromEntries(new FormData(form)))
  expect(await draft()).toEqual({
    template: 'spot.yml', title: '[Fan recreation] Rocky (1976)', guide: 'rocky-1976',
    contribution: 'Fan recreation', source: 'https://example.org/my-photo',
  })
  await page.getByRole('button', { name: 'Mark as recreated' }).click()
  await expect(page.locator('.spot-map img')).toHaveCount(0)
  await correction.check()
  await expect(community.getByLabel('Latitude')).toHaveValue('')
  await expect(community.getByLabel('Public source for this spot')).toHaveValue('')
  const map = community.getByRole('img', { name: /Map centered/ })
  await map.click()
  const rocky = await page.getByRole('link', { name: 'Open in Google Maps' }).getAttribute('href')
  const [lat, lon] = new URL(rocky).searchParams.get('query').split(',').map(Number)
  expect(Number(await community.getByLabel('Latitude').inputValue())).toBeCloseTo(lat, 4)
  expect(Number(await community.getByLabel('Longitude').inputValue())).toBeCloseTo(lon, 4)
  await map.click({ position: { x: 10, y: 10 } })
  expect(Number(await community.getByLabel('Latitude').inputValue())).toBeGreaterThan(lat)
  expect(Number(await community.getByLabel('Longitude').inputValue())).toBeLessThan(lon)
  await community.getByLabel('Latitude').fill('91')
  await community.getByLabel('Longitude').fill('-75.18')
  await community.getByLabel('Landmark').fill('Facing the steps')
  await community.getByLabel('Public source for this spot').fill('https://example.org/view')
  expect(await community.locator('form').evaluate(form => form.checkValidity())).toBe(false)
  await community.getByLabel('Latitude').fill('39.96')
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320)
  const url = 'https://github.com/SuveenE/movie-scenes-irl/issues/new'
  await context.route(url + '?*', route => route.fulfill({ body: '' }))
  const request = context.waitForEvent('request', request => request.url().startsWith(url))
  await community.getByRole('button', { name: 'Review on GitHub' }).click()
  const submitted = await request
  expect(submitted.method()).toBe('GET')
  expect(Object.fromEntries(new URL(submitted.url()).searchParams)).toEqual({
    template: 'spot.yml', title: '[Camera position] Rocky (1976)', guide: 'rocky-1976',
    contribution: 'Camera position', source: 'https://example.org/view', latitude: '39.96',
    longitude: '-75.18', landmark: 'Facing the steps',
  })
})

test('the venue and a sourced camera spot each retain their own directions', async ({ page }) => {
  const entry = JSON.parse(readFileSync('data/chicago/the-batman-2022-adams-wabash.json', 'utf8'))
  const spot = entry.cameraSpot
  await page.setViewportSize({ width: 320, height: 650 })
  await page.goto('/#scene/' + entry.id)
  const href = point => `https://www.google.com/maps/search/?api=1&query=${point.lat},${point.lon}`
  await expect(page.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute('href', href(entry))
  await expect(page.getByRole('link', { name: 'Camera spot' })).toHaveAttribute('href', href(spot))
  await expect(page.getByRole('link', { name: 'Source checked ' + spot.verifiedOn })).toHaveAttribute('href', spot.source)
  await expect(page.locator('.camera-spot')).toContainText(spot.note)
  await expect(page.locator('.camera-spot')).toContainText('Face north (0°)')
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320)
  await page.goto('/#scene/' + franklin)
  await expect(page.locator('.guide-heading')).toContainText('The Dark Knight')
  await expect(page.locator('.pin-kind')).toContainText('Venue pin')
  await expect(page.locator('.camera-spot')).toHaveCount(0)
})
