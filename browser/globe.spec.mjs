import { test, expect } from '@playwright/test'

async function pinCenter(page) {
  const pin = page.locator('.map-pin.selected')
  await pin.waitFor()
  const box = await pin.boundingBox()
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function expectPinNear(page, {x, y}) {
  await expect.poll(async () => {
    const pin = await pinCenter(page)
    return Math.hypot(pin.x - x, pin.y - y)
  }, {timeout: 1500}).toBeLessThan(2)
}

test.beforeEach(async ({page}) => {
  await page.route(/^https:/, route => route.abort())
  await page.goto('/#globe/the-dark-knight-2008')
  await page.locator('.map-pin.selected').waitFor()
  await page.evaluate(() => document.fonts.ready)
})

test.describe('touchscreen', () => {
  test.use({hasTouch: true, viewport: {width: 390, height: 844}})

  test('pinching over Chicago follows the midpoint and keeps the page still', async ({page}) => {
    const session = await page.context().newCDPSession(page)
    const start = await pinCenter(page)
    const touch = (type, radius, dx = 0, dy = 0) => session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: radius ? [-1, 1].map((side, id) => ({
        id, x: start.x + dx + side * radius, y: start.y + dy,
      })) : [],
    })
    const zoomOut = page.getByLabel('Zoom out')
    await touch('touchStart', 18)
    await touch('touchMove', 36)
    await expect(zoomOut).toBeEnabled({timeout: 1500})
    await expectPinNear(page, start)
    await touch('touchMove', 54, 14, 10)
    await touch('touchEnd')
    await expectPinNear(page, {x: start.x + 14, y: start.y + 10})
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await page.evaluate(() => [scrollY, visualViewport.scale])).toEqual([0, 1])
    await touch('touchStart', 60)
    await touch('touchMove', 14)
    await touch('touchEnd')
    await expect(zoomOut).toBeDisabled()
    await page.locator('.map-pin.selected').tap()
    await expect(page.getByRole('dialog')).toBeVisible()
  })
})

test('trackpad pinch keeps the pin under the cursor and allows ordinary scrolling', async ({page}) => {
  const start = await pinCenter(page)
  const wheel = (ctrlKey, deltaY) => page.locator('.map-pin.selected').evaluate((el, args) =>
    el.dispatchEvent(new WheelEvent('wheel', {bubbles: true, cancelable: true, ...args})),
    {ctrlKey, deltaY, clientX: start.x, clientY: start.y})
  expect(await wheel(false, -80)).toBe(true)
  await expect(page.getByLabel('Zoom out')).toBeDisabled()
  expect(await wheel(true, -80)).toBe(false)
  await expect(page.getByLabel('Zoom out')).toBeEnabled()
  await expectPinNear(page, start)
  await wheel(true, 120)
  await expect(page.getByLabel('Zoom out')).toBeDisabled()
  await expectPinNear(page, start)
})
