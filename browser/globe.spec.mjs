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
  }).toBeLessThan(2)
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
    const count = page.locator('.map-pin.selected .pin-count')
    const initial = Number(await count.textContent())
    await touch('touchStart', 18)
    await touch('touchMove', 36)
    await expect(zoomOut).toBeEnabled()
    await expectPinNear(page, start)
    expect(Number(await count.textContent())).toBeLessThan(initial)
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

  test('lifting one finger resumes the drag and cancelling releases the pin', async ({page}) => {
    const session = await page.context().newCDPSession(page)
    const start = await pinCenter(page)
    const point = (id, offset) => ({id, x: start.x + offset, y: start.y})
    const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', {type, touchPoints})
    await touch('touchStart', point(1, -15), point(2, 15))
    await touch('touchMove', point(1, -60), point(2, 60))
    await expect(page.getByLabel('Zoom out')).toBeEnabled()
    await touch('touchEnd', point(1, -60))
    await expectPinNear(page, start)
    await touch('touchMove', point(2, 75))
    await touch('touchCancel')
    await expect.poll(async () => Math.abs((await pinCenter(page)).x - start.x - 15)).toBeLessThan(9)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByLabel('Recenter on selected scene').click()
    await expectPinNear(page, start)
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

test('simulated WebKit gesture scales zoom around the cursor up to the globe limit', async ({page}) => {
  const start = await pinCenter(page)
  const gesture = (type, scale) => page.locator('.globe').evaluate((el, {type, ...event}) =>
    el.dispatchEvent(Object.assign(new Event(type, {cancelable: true}), event)),
    {type, scale, clientX: start.x, clientY: start.y})
  await gesture('gesturestart', 1)
  await gesture('gesturechange', 3)
  await gesture('gesturechange', 4)
  await expect(page.getByLabel('Zoom out')).toBeEnabled()
  await expect(page.getByLabel('Zoom in')).toBeEnabled()
  await gesture('gesturechange', 9)
  await expect(page.getByLabel('Zoom in')).toBeDisabled()
  await expectPinNear(page, start)
})

test('footer keeps source and contribution links without catalog totals', async ({page}) => {
  const footer = page.getByRole('contentinfo')
  await expect(footer).not.toContainText(/\d[\d,]*\s+(?:scenes|countries|territories)/i)
  await expect(footer.getByRole('link', {name: 'All credits'})).toBeVisible()
  await expect(footer.getByRole('link', {name: 'Copyright & takedowns'})).toBeVisible()
  await expect(footer.getByRole('link', {name: 'Add a scene'})).toBeVisible()
  await expect(footer.getByRole('link', {name: 'GitHub'})).toBeVisible()
})

test('rotation can be interrupted without resuming under the pointer', async ({page}) => {
  await page.clock.install({time: new Date('2026-01-01T00:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
  const pin = page.locator('.map-pin.selected')
  const left = () => pin.evaluate(el => parseFloat(el.style.left))
  const start = await left()
  await page.getByLabel('Rotate east').evaluate(button => button.click())
  await page.clock.runFor(64)
  const during = await left()
  expect(during).toBeLessThan(start)
  await page.locator('.globe').dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0 })
  await page.clock.runFor(240)
  expect(await left()).toBe(during)
  await page.locator('.globe').dispatchEvent('pointerup', { pointerId: 1, pointerType: 'mouse' })
  await page.getByLabel('Recenter on selected scene').evaluate(button => button.click())
  await page.clock.runFor(240)
  expect(await left()).toBe(start)
})

test('reduced motion jumps straight to the selected view', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install({time: new Date('2026-01-01T00:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
  const pin = page.locator('.map-pin.selected')
  const start = await pinCenter(page)
  await page.getByLabel('Rotate east').evaluate(button => button.click())
  const rotated = await pinCenter(page)
  expect(rotated.x).toBeLessThan(start.x)
  await page.clock.runFor(250)
  expect(await pinCenter(page)).toEqual(rotated)
  await page.getByLabel('Recenter on selected scene').evaluate(button => button.click())
  await expect(pin).toBeVisible()
  expect(await pinCenter(page)).toEqual(start)
})
