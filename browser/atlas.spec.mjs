import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { chartSource, imdbRank } from '../src/catalog/chart.ts'

const catalog = JSON.parse(readFileSync('src/catalog/generated.json','utf8'))
const rocky = catalog.find(s => s.id === 'rocky-1976')
const bangkok = catalog.find(s => s.id === 'the-hangover-part-ii')
let referenceFixture, placeFixture
test.beforeAll(async ({browser}) => {
  const page = await browser.newPage()
  const fixtures = await page.evaluate(() => ['#cc0000', '#0000cc'].map(color => {
    const canvas = document.createElement('canvas')
    canvas.width = 1440
    canvas.height = 720
    const context = canvas.getContext('2d')
    context.fillStyle = color
    context.fillRect(0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png').split(',')[1]
  }))
  await page.close()
  referenceFixture = Buffer.from(fixtures[0], 'base64')
  placeFixture = Buffer.from(fixtures[1], 'base64')
})
const panels = new Map(catalog.filter(s => s.placeView?.screenPosition).map(s => [s.placeView.url, s.placeView]))
const views = new Set(catalog.map(s => s.placeView?.url).filter(Boolean))

test.beforeEach(async ({page}) => {
  await page.route(/^https:\/\//, route => {
    const request = route.request()
    if (request.resourceType() !== 'image') return route.abort()
    const panel = panels.get(request.url())
    if (panel) {
      const h = Math.round(1440 / panel.screenRatio)
      const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="${2*h}">
        <rect width="1440" height="${2*h}" fill="red"/>
        <rect y="${panel.screenPosition === 'top' ? 0 : h}" width="1440" height="${h}" fill="blue"/>
      </svg>`
      return route.fulfill({contentType: 'image/svg+xml', body: picture})
    }
    return route.fulfill({ contentType: 'image/png', body: views.has(request.url()) ? placeFixture : referenceFixture })
  })
})

test('turn, zoom, open a cluster and follow its first scene', async ({ page }) => {
  await page.goto('/#globe/tears-of-steel')
  const map = page.locator('.globe canvas')
  await expect(page.locator('.map-pin.selected')).toBeVisible()
  const before = await map.evaluate(c => c.toDataURL())
  const box = await page.locator('.map-pin.selected').boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 120, box.y + box.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => map.evaluate((c, before) => c.toDataURL() !== before, before)).toBeTruthy()
  await page.getByLabel('Zoom in').click()
  await expect(page.getByLabel('Zoom out')).toBeEnabled()
  await page.getByLabel('Recenter on selected scene').click()
  await page.locator('.map-pin.selected').click()
  const dialog = page.getByRole('dialog')
  const filter = dialog.getByLabel('Filter this area')
  await filter.fill('unknown-film-name')
  await dialog.getByText('Clear filter').click()
  await filter.fill('tears 2012')
  await filter.press('ArrowLeft')
  await expect(page).toHaveURL(/#globe\/tears-of-steel$/)
  await expect(dialog.locator('.pick-row')).toHaveCount(1)
  await dialog.getByText('Tears of Steel').click()
  await expect(page).toHaveURL(/#scene\/tears-of-steel$/)
  if (catalog.find(s => s.id === 'tears-of-steel').frame) {
    const edge = page.getByRole('button', { name: /Check the right edge/ })
    await edge.click()
    await expect(edge).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.pair-film .picture button:not(.enlarge)')).toHaveCount(0)
  }
  await page.getByText('Show on globe').click()
  await page.getByLabel('Next scene').click()
  await expect(page.getByRole('heading', {level:1})).toContainText('Crazy Rich Asians')
})

test('a pin names nearby countries on hover, focus and in the picker', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900})
  await page.goto('/#globe/the-hangover-part-ii')
  const southeast = page.getByRole('button', {name: /Singapore.*Malaysia|Malaysia.*Singapore/})
  const tip = page.getByRole('tooltip')
  await southeast.hover({timeout: 4000})
  await expect(tip).toContainText('Singapore')
  await expect(tip).toContainText('Kuala Lumpur, Malaysia')
  await expect(page.locator('h1')).toContainText('The Hangover Part II')
  await page.keyboard.press('Escape')
  await expect(tip).toHaveCount(0)
  await page.mouse.move(0, 0)
  await southeast.focus()
  await expect(tip).toContainText('Singapore')
  await page.keyboard.press('Enter')
  const picker = page.getByRole('dialog')
  const malaysia = picker.getByText(/Kuala Lumpur, Malaysia/)
  const singapore = catalog.filter(s => s.city === 'Singapore')
  await expect(malaysia).toHaveCount(catalog.filter(s => s.city === 'Kuala Lumpur' && s.country === 'Malaysia').length)
  await picker.getByLabel('Filter this area').fill('Singapore')
  await expect(malaysia).toHaveCount(0)
  await expect(picker.locator('.pick-row')).toHaveCount(singapore.length)
  expect((await picker.locator('.pick-row strong').allTextContents()).sort()).toEqual(
    singapore.map(s => s.film + ' ' + s.year).sort())
  await picker.getByText('Crazy Rich Asians').click()
  await expect(page.locator('h1')).toContainText('Crazy Rich Asians')
})

test('open Rocky and share easy shots with both filters intact', async ({page}) => {
  await page.goto('/')
  await expect(page.locator('h1')).toContainText('Rocky 1976')
  await page.getByRole('link', {name: 'Explore', exact: true}).click()
  await page.getByRole('button', {name: /^Ease of recreation/}).click()
  await page.getByRole('button', {name: /Easy shots only/}).click()
  await page.getByRole('button', {name: 'Done'}).click()
  await page.getByLabel('Film frames only').check()
  await page.getByRole('textbox').fill('Rocky 1976')
  await page.reload()
  await expect(page).toHaveURL(/easy=1/)
  await expect(page.getByRole('button', {name: /^Ease of recreation/})).toHaveText('4–5 · Easy')
  await expect(page.getByLabel('Film frames only')).toBeChecked()
  if (rocky.withheld?.length) {
    await expect(page.getByRole('listitem')).toHaveCount(0)
  } else {
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await page.getByRole('listitem').getByRole('link').click()
    await expect(page).toHaveURL(/#scene\/rocky-1976$/)
    await page.goBack()
  }
  await page.getByRole('textbox').fill('Lost in Translation')
  await expect(page.getByRole('listitem')).toHaveCount(0)
  await page.getByRole('button', { name: 'Show all scenes' }).click()
  await expect(page.getByRole('listitem').first()).toContainText('Lost in Translation')
})

async function expectResultCount(page, expected) {
  await expect(page.locator('h1 .year')).toHaveText(String(expected))
  const rows = page.locator('.results li')
  if (!expected) return expect(rows).toHaveCount(0)
  await expect(rows.first()).toHaveAttribute('aria-setsize', String(expected))
}

async function scrollThroughResults(page, expected) {
  const rows = page.locator('main li')
  await expect(rows.first()).toBeVisible()
  let count = await rows.count()
  while (count < expected) {
    await rows.last().scrollIntoViewIfNeeded()
    await page.waitForFunction(n => document.querySelectorAll('main li').length > n, count)
    count = await rows.count()
  }
  await expect(rows).toHaveCount(expected)
  await expect(page.getByRole('button', {name: 'Show more results'})).toHaveCount(0)
}

test('Explore loads more rows on scroll and resets after a new search', async ({page}) => {
  test.setTimeout(90_000)
  await page.goto('/#index')
  const rows = page.locator('.results li')
  await expect(rows.first()).toHaveAttribute('aria-setsize', String(catalog.length))
  const firstBatch = await rows.count()
  expect(firstBatch).toBeLessThan(catalog.length)
  await rows.last().scrollIntoViewIfNeeded()
  await expect(rows.nth(firstBatch)).toBeAttached()
  await page.getByRole('textbox').fill('Rocky 1976')
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText('Rocky')
  await page.getByRole('button', {name: 'Clear search'}).click()
  await expect(rows).toHaveCount(firstBatch)
  await expect(page.getByRole('textbox')).toBeFocused()
  await scrollThroughResults(page, catalog.length)
  const ids = await page.locator('.results li a').evaluateAll(links => links.map(a => a.hash.slice(7)))
  expect(ids.sort()).toEqual(catalog.map(s => s.id).sort())
})

test('keyboard loading works without scroll observers and keeps every city stop', async ({page}) => {
  await page.addInitScript(() => { window.IntersectionObserver = undefined })
  await page.goto('/#index?q=Los+Angeles')
  const rows = page.locator('.city-results li')
  const more = page.getByRole('button', {name: 'Show more results'})
  await expect(more).toBeVisible()
  const city = catalog.filter(s => s.city === 'Los Angeles')
  await expect(rows.first()).toHaveAttribute('aria-setsize', String(city.length))
  while (await more.count()) {
    const count = await rows.count()
    await more.press('Enter')
    await expect(rows.nth(count).locator('a').first()).toBeFocused()
  }
  await expect(rows).toHaveCount(city.length)
  const ids = await rows.locator('a').evaluateAll(links => links.map(a => a.hash.slice(7)))
  expect(ids.sort()).toEqual(city.map(s => s.id).sort())
})

test('choose multiple scores and decades, then reset without losing search', async ({page}) => {
  await page.setViewportSize({width: 320, height: 680})
  await page.goto('/#index')
  const rating = page.getByRole('button', {name: /^Ease of recreation/})
  const decade = page.getByRole('button', {name: /^Release decade/})
  const rows = page.getByRole('listitem')
  const done = page.getByRole('button', {name: 'Done'})
  await decade.click()
  await page.getByRole('checkbox', {name: '1990s'}).check()
  await done.click()
  await rating.click()
  const clear = page.getByRole('button', {name: 'Clear', exact: true})
  for (let i = 1; i <= 5; i++) {
    if (i > 1) await clear.click()
    await page.getByRole('checkbox', {name: new RegExp('^' + i + ' / 5')}).check()
    await expectResultCount(page, catalog.filter(s => s.ease === i && s.year >= 1990 && s.year < 2000).length)
  }
  await page.getByRole('checkbox', {name: '3 / 5'}).check()
  await done.click()
  await decade.click()
  await page.getByRole('checkbox', {name: '2000s'}).check()
  await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320)
  await page.keyboard.press('Escape')
  await expect(decade).toBeFocused()
  await page.reload()
  await expect(decade).toHaveText('2 decades')
  await expect(rating).toHaveText('3 or 5')
  await expectResultCount(page, catalog.filter(s => [5, 3].includes(s.ease) && s.year >= 1990 && s.year < 2010).length)
  await page.getByRole('textbox').fill('Rocky 1976')
  await expect(rows).toHaveCount(0)
  await page.getByText('Clear filters', {exact:true}).click()
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText('Ease of recreation 5/5')
  await expect(page.getByRole('textbox')).toHaveValue('Rocky 1976')
})

test('IMDb chart cutoffs sort available guides by rank and combine with other filters', async ({page}) => {
  await page.goto('/#index')
  const chart = page.getByRole('button', {name: /^IMDb chart/})
  for (const limit of [200, 220, 250]) {
    await chart.click()
    await page.getByRole('button', {name: 'Top ' + limit, exact: true}).click()
    await expect(chart).toHaveText('Top ' + limit)
    const ranks = catalog.map(s => imdbRank(s.imdb)).filter(rank => rank <= limit).sort((a, b) => a - b)
    await scrollThroughResults(page, ranks.length)
    const labels = page.getByText(/^IMDb #\d+$/)
    await expect(labels).toHaveText(ranks.map(rank => 'IMDb #' + rank))
    await expect(page.getByRole('status')).toContainText(new Set(ranks).size + ' films')
    await expect(page.getByRole('link', {name: /snapshot/})).toHaveAttribute('href', chartSource)
  }
  await page.getByRole('button', {name: /^Release decade/}).click()
  await page.getByRole('checkbox', {name: '2000s'}).check()
  await page.getByRole('button', {name: 'Done'}).click()
  await page.getByRole('textbox').fill('Chicago')
  await page.reload()
  await expect(chart).toHaveText('Top 250')
  await expect(page.getByRole('listitem').first()).toContainText('IMDb #3')
  await expect(page.getByRole('listitem').first()).toContainText('The Dark Knight')
  await expect(page.locator('main li a')).toHaveCount(catalog.filter(s =>
    s.city === 'Chicago' && s.year >= 2000 && s.year < 2010 && imdbRank(s.imdb) <= 250).length)
})

test('the matching angle filter uses reviewed pairs and keeps the link shareable', async ({page}) => {
  await page.goto('/#index?angle=aligned')
  const filter = page.getByRole('button', {name: /^Location photo/})
  await expect(filter).toHaveText('Matching angle')
  const rows = page.getByRole('listitem')
  await expectResultCount(page, catalog.filter(s => s.angle === 'aligned').length)
  await filter.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('checkbox', {name: 'Matching angle'})).toBeFocused()
  await page.getByRole('checkbox', {name: 'Similar angle'}).check()
  await expectResultCount(page, catalog.filter(s => ['aligned', 'similar'].includes(s.angle)).length)
  await page.getByRole('checkbox', {name: 'Matching angle'}).uncheck()
  await page.getByRole('heading', {level: 1}).click()
  await expect(filter).toHaveAttribute('aria-expanded', 'false')
  await page.reload()
  await expectResultCount(page, catalog.filter(s => s.angle === 'similar').length)
  await rows.first().getByRole('link').click()
  await expect(page.locator('.pair-place .pair-label')).toContainText('Similar angle')
  await page.getByText('Show on globe').click()
  await expect(page.locator('.peek figcaption').last()).toContainText('Similar angle')
})

test('search, regional filters and saved scenes survive navigation', async ({page}) => {
  await page.goto('/')
  await expect(page.locator('.map-pin.selected')).toBeVisible()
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

test('restricted locations keep the two references without photo comparison or camera controls', async ({page}) => {
  const entry = catalog.find(s => s.filesOnly && s.still)
  await page.goto('/#scene/' + entry.id)
  await expect(page.locator('.pair-film canvas')).toBeVisible()
  await expect(page.locator('.in-person')).toBeVisible()
  await expect(page.getByText(/Compare photos|Slide to compare|Match the shot/)).toHaveCount(0)
  await expect(page.locator('input[type=file]')).toHaveCount(0)
})

test('camera shuts down after a capture', async ({page}) => {
  const entry = catalog.find(s => !s.filesOnly && !s.still?.linkedPreview && (s.frame || s.still))
  await page.goto('/#scene/' + entry.id)
  await page.getByText('Match the shot').click()
  await page.getByText('Use my camera').click()
  await expect(page.getByText('Take photo')).toBeVisible()
  const stream = await page.locator('video').evaluateHandle(v => v.srcObject)
  await page.getByText('Take photo').click()
  await expect(page.getByText('Save photo')).toBeVisible()
  await expect.poll(() => stream.evaluate(s => s.active)).toBe(false)
  await expect(page.locator('.capture-film')).toHaveCount(0)
  const download = page.waitForEvent('download')
  await page.getByText('Save photo').click()
  expect((await download).suggestedFilename()).toBe('movie-scenes-irl.jpg')
})

test('every mobile guide fits, loads its media, and has a working map link', async ({page}) => {
  test.setTimeout(Math.max(90_000, catalog.length * 250))
  await page.setViewportSize({ width: 360, height: 800 })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/')
  for (const scene of catalog) {
    await page.evaluate(id => { location.hash = 'scene/' + id }, scene.id)
    await expect(page.locator('h1')).toContainText(scene.film)
    await expect(page.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute('href', /maps\/search/)
    if (scene.frame || scene.still) {
      await expect(page.locator('.reading p')).toHaveText(scene.analysis)
      await expect(page.locator('.film-credits')).toContainText(scene.credits.cinematography[0])
      await expect(page.locator('.film-credits')).toContainText(scene.credits.production[0])
      const film = page.locator('.pair-film[aria-busy=false] canvas')
      await film.waitFor()
      expect(await film.evaluate(c => c.width)).toBeLessThanOrEqual(720)
      await expect(page.locator('.pair-film .pair-label a')).toHaveCount(0)
    }
    else if (scene.withheld?.includes('film')) {
      await expect(page.getByText('Film image withheld.')).toBeVisible()
      await expect(page.locator('.pair-film canvas')).toHaveCount(0)
    }
    if (scene.placeView?.screenPosition) {
      await expect(page.locator('canvas.in-person[data-ready]')).toBeVisible()
      await expect(page.locator('.pair-label a')).toHaveCount(0)
    } else if (scene.photo || scene.placeView) await page.locator('img.in-person').evaluate(img => img.decode())
    else await expect(page.locator('figure svg.locator')).toBeVisible()
    const layout = await page.evaluate(() => {
      const film = document.querySelector('.pair-film').getBoundingClientRect()
      const photo = document.querySelector('.pair-place').getBoundingClientRect()
      return {
        width: document.body.scrollWidth,
        paired: film.right < photo.left,
        steps: document.querySelectorAll('.steps li').length,
        first: document.querySelector('.steps li')?.textContent,
        coordinates: document.querySelector('.shot-meta button')?.textContent,
        maps: document.querySelectorAll('.scene-map iframe').length,
      }
    })
    expect(layout.width, scene.id).toBe(360)
    expect(layout.paired, scene.id).toBe(true)
    expect(layout.steps, scene.id).toBeGreaterThan(1)
    if (scene.setup) expect(layout.first, scene.id).toContain(scene.setup)
    expect(layout.maps, scene.id).toBe(0)
    const lat = Math.abs(scene.lat).toFixed(4) + (scene.lat >= 0 ? '°N' : '°S')
    const lon = Math.abs(scene.lon).toFixed(4) + (scene.lon >= 0 ? '°E' : '°W')
    expect(layout.coordinates?.trim().split(/\s+/), scene.id).toEqual([lat, lon])
  }
  expect(errors).toEqual([])
})

test('the frame time appears once and both image licenses stay visible on a phone', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844})
  const scene = catalog.find(s => s.id === 'tears-of-steel')
  await page.goto('/#scene/' + scene.id)
  const pair = page.getByRole('region', {name: 'Film and location'})
  await expect(pair.getByText(scene.frame.time)).toHaveCount(1)
  await expect(pair.getByRole('link', {name: 'License'})).toHaveAttribute('href', scene.frame.license)
  await expect(pair.getByRole('link', {name: scene.photo.license})).toHaveAttribute('href', scene.photo.licenseUrl)
  await expect(pair.getByRole('link', {name: 'Full size'})).toBeVisible()
})

test('the contributor form downloads a valid scene and preserves edits', async ({page}) => {
  await page.goto('/')
  await page.getByRole('link', {name:'Add a scene'}).click()
  const values = {
    film: 'Test Film', year: '2009', place: 'Public Square', city: 'Singapore', country: 'Singapore',
    lat: '1.23', lon: '103.8', scene: 'A quiet afternoon', description: 'A fixture for the form.',
    source: 'https://example.org/location',
  }
  for (const [name, value] of Object.entries(values)) await page.locator(`form [name="${name}"]`).fill(value)
  await page.getByLabel('Ease of recreation').selectOption('4')
  await page.getByText('Preview scene').click()
  await expect(page.locator('.draft .ease')).toContainText('Ease of recreation 4/5')
  await page.getByText('Edit details').click()
  await expect(page.getByLabel('Filming location')).toHaveValue(values.place)
  await page.getByText('Preview scene').click()
  const pending = page.waitForEvent('download')
  await page.getByText('Download JSON').click()
  const file = await pending
  expect(file.suggestedFilename()).toBe('test-film-2009-public-square.json')
  const draft = JSON.parse(readFileSync(await file.path(), 'utf8'))
  expect(draft).toMatchObject({...values, ease:4, year:2009, lat:1.23, lon:103.8, id:'test-film-2009-public-square'})
})

test('frame-only search filters out stills and preserves the selection in the URL', async ({page}) => {
  await page.goto('/#index')
  await page.getByLabel('Film frames only').check()
  await expectResultCount(page, catalog.filter(s => s.frame || s.still?.kind === 'frame').length)
  await page.getByRole('textbox').fill('Bangkok')
  await page.reload()
  await expect(page.getByLabel('Film frames only')).toBeChecked()
  await expect(page.getByRole('textbox')).toHaveValue('Bangkok')
  const row = page.getByRole('link', {name: /The Hangover Part II/})
  if (!bangkok.still) await expect(row).toHaveCount(0)
  else if (!bangkok.photo) await expect(row.locator('img')).toHaveCount(0)
  else await expect(row.locator('img')).toHaveAttribute('src', '/places/' + bangkok.photo.file)
  await page.getByRole('textbox').fill('The Second Jungle Book')
  const expected = catalog.find(s => s.id === 'the-second-jungle-book')
  await expect(page.getByRole('listitem')).toHaveCount(expected.still?.kind === 'frame' ? 1 : 0)
  await page.getByLabel('Film frames only').uncheck()
  await expect(page.getByRole('listitem')).toHaveCount(1)
})

test('a linked preview opens its excerpt and stays out of the camera', async ({page}) => {
  const entry = catalog.find(s => s.still?.linkedPreview)
  if (!entry) {
    const clip = catalog.find(s => s.sourceOnly?.film?.source.startsWith('https://www.youtube.com/'))
    expect(clip).toBeTruthy()
    await page.goto('/#scene/' + clip.id)
    await expect(page.locator('.pair-film .absent a')).toHaveAttribute('href', clip.sourceOnly.film.source)
    await expect(page.locator('.pair-film canvas')).toHaveCount(0)
    await expect(page.getByText('Match the shot')).toHaveCount(0)
    return
  }
  await page.goto('/#scene/' + entry.id)
  await expect(page.locator('.pair-film[aria-busy=false] a:has(canvas)')).toHaveAttribute('href', entry.still.source)
  await expect(page.getByText('Slide to compare')).toHaveCount(0)
  await expect(page.getByText('Match the shot')).toHaveCount(0)
})

test('each available reference type keeps its label during alignment', async ({page}) => {
  const eligible = catalog.filter(s => s.still && !s.filesOnly && !s.still.linkedPreview)
  const examples = new Map(eligible.map(s => [s.still.kind, s]))
  expect(examples.size).toBeGreaterThan(0)
  for (const [kind, entry] of examples) {
    const label = kind === 'frame' ? 'Film frame' : 'Film still'
    await page.goto('/#scene/' + entry.id)
    await expect(page.locator('.pair-film[aria-busy=false] .pair-label')).toHaveText(label)
    await expect(page.getByText(/exact frame in the released film is unconfirmed/)).toHaveCount(kind === 'still' ? 1 : 0)
    await page.getByText('Match the shot').click()
    await expect(page.locator('.capture-film')).toHaveAccessibleName(new RegExp(label))
  }
})

test('a failed remote frame offers its source and hides the camera', async ({page}) => {
  await page.route(/^https:\/\//, route => route.abort())
  const entry = catalog.find(s => s.still && s.photo?.area && !s.filesOnly) ?? catalog.find(s => s.still && !s.filesOnly)
  await page.goto('/#scene/' + entry.id)
  if (entry.photo?.area) await expect(page.getByText('Area photo')).toBeVisible()
  await expect(page.getByText('See the source')).toBeVisible()
  await expect(page.getByText('Match the shot')).toHaveCount(0)
  await page.goto('/#scene/does-not-exist')
  await expect(page.getByRole('heading', {name:'Scene unavailable'})).toBeVisible()
  await page.getByText('Explore scenes').click()
  await expect(page.locator('.results li').first()).toHaveAttribute('aria-setsize', String(catalog.length))
})

test('globe and menu stay inside a small phone screen for every film', async ({page}) => {
  test.setTimeout(Math.max(90_000, catalog.length * 100))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({width:320, height:640})
  await page.goto('/')
  for (const scene of catalog) {
    await page.evaluate(id => { location.hash = 'globe/' + id }, scene.id)
    await expect(page.locator('h1')).toContainText(scene.film)
    await expect(page.locator('.loading-pair')).toHaveCount(0)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), scene.id).toBe(320)
  }
})

for (const width of [390, 1440]) {
  test(`scene arrows keep the globe, previews and buttons still at ${width}px`, async ({page}) => {
    await page.setViewportSize({width, height: 844})
    await page.goto('/')
    const next = page.getByLabel('Next scene')
    const pair = page.locator('.peek .mat')
    const anchors = [next, page.getByLabel('Previous scene'), page.locator('.globe canvas'), pair.first(), pair.last()]
    const layout = async film => {
      await expect(page.locator('h1')).toContainText(film)
      await expect(page.locator('.loading-pair')).toHaveCount(0)
      await expect(page.getByText('Loading frame…')).toHaveCount(0)
      await page.evaluate(() => document.fonts.ready)
      return Promise.all(anchors.map(item => item.boundingBox()))
    }

    await next.scrollIntoViewIfNeeded()
    const baseline = await layout('Rocky')
    const button = baseline[0]
    for (const film of ['The Hangover Part II', 'La La Land']) {
      await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2)
      expect(await layout(film), film).toEqual(baseline)
    }
    await page.keyboard.press('ArrowLeft')
    expect(await layout('The Hangover Part II')).toEqual(baseline)
    await page.keyboard.press('ArrowRight')
    expect(await layout('La La Land')).toEqual(baseline)

    const longest = field => catalog.reduce((a, b) => a[field].length > b[field].length ? a : b)
    for (const entry of [longest('film'), longest('description'), catalog.at(-1)]) {
      await page.goto('/#globe/' + entry.id)
      expect(await layout(entry.film), entry.id).toEqual(baseline)
    }
  })
}

test('the opening pair shows the entire selected frame beside its location even on a phone', async ({page}) => {
  await page.setViewportSize({width: 375, height: 810})
  await page.goto('/')
  const frame = page.locator('.peek .mat').first()
  const photo = page.locator('.peek .mat').last()
  if (rocky.withheld?.includes('film')) await expect(frame).toHaveText('Frame withheld')
  else {
    await expect(frame.locator('canvas')).toHaveAccessibleName(/Rocky/)
    await expect(frame.locator('canvas')).toBeInViewport()
  }
  if (rocky.withheld?.includes('location')) await expect(photo.locator('.locator')).toBeInViewport()
  else await expect(photo.locator('img')).toBeInViewport()
  const left = await frame.boundingBox()
  const right = await photo.boundingBox()
  expect(left.x + left.width).toBeLessThan(right.x)
  expect(left.y).toBeCloseTo(right.y, 0)
  await page.getByLabel('Next scene').click()
  if (bangkok.withheld?.includes('film')) {
    await expect(frame).toHaveText('Frame withheld')
    await expect(frame.locator('canvas')).toHaveCount(0)
  } else {
    await expect(frame.locator('canvas')).toHaveAccessibleName(/Phil.*Stu.*Alan/)
    await expect(frame.locator('canvas')).toHaveAttribute('height', '150')
  }
  if (bangkok.withheld?.includes('location')) await expect(photo.locator('.locator')).toBeVisible()
  else await expect(photo.locator('img')).toHaveAttribute('src', '/places/the-hangover-part-ii.webp')
  await frame.click()
  await expect(page).toHaveURL(/#scene\/the-hangover-part-ii$/)
})

test('if a frame fails on the globe, the location stays visible and the next film recovers', async ({page}) => {
  const [first, second] = catalog.filter(s => s.still && (s.photo || s.placeView))
  await page.route(first.still.url, route => route.abort())
  await page.goto('/#globe/' + first.id)
  await expect(page.getByText('Frame unavailable')).toBeVisible()
  await expect(page.locator('.peek .location-photo')).toBeVisible()
  await page.goto('/#globe/' + second.id)
  await expect(page.locator('.peek .on-screen')).toHaveAccessibleName(second.still.alt)
  await expect(page.getByText('Frame unavailable')).toHaveCount(0)
})

test('the index loads only locations, the globe loads one frame and the camera reuses the guide reference', async ({page}) => {
  const filmURLs = new Set(catalog.map(s => s.still?.url).filter(Boolean))
  const requested = []
  page.on('request', request => {
    if (filmURLs.has(request.url()) || request.url().includes('/frames/')) requested.push(request.url())
  })
  await page.goto('/#index?frames=1')
  await expect(page.locator('li img').first()).toBeVisible()
  const entry = catalog.find(s => !s.filesOnly && s.still && !s.still.linkedPreview && s.photo)
  expect(requested).toEqual([])
  await page.goto('/#globe/' + entry.id)
  await expect(page.locator('.mat img')).toHaveAttribute('src','/places/' + entry.photo.file)
  await expect(page.locator('.peek .on-screen')).toHaveAttribute('width', '360')
  const src = entry.still.url
  expect(requested).toEqual([src])
  await expect(page.locator('.peek figcaption a').first()).toHaveAttribute('href', entry.still.source)
  expect(await page.locator('.peek a').evaluateAll(links => links.map(a => a.href))).not.toContain(src)
  await page.getByText('View scene').click()
  await expect(page.locator('canvas.on-screen')).toHaveAttribute('width', '720')
  expect(new Set(requested)).toEqual(new Set([src]))
  const guideRequests = requested.length
  expect(await page.locator('a').evaluateAll(links => links.map(a => a.href))).not.toContain(src)
  const location = page.locator('img.in-person')
  await expect(location).toHaveAttribute('src','/places/' + entry.photo.file)
  const frameBox = await page.locator('.pair-film').boundingBox()
  const photoBox = await page.locator('.pair-place').boundingBox()
  expect(frameBox.x + frameBox.width).toBeLessThan(photoBox.x)
  await expect(page.getByText('Slide to compare')).toHaveCount(0)
  await page.getByText('Match the shot').click()
  await expect(page.locator('canvas.capture-film')).toHaveAttribute('width', '720')
  expect(requested).toHaveLength(guideRequests)
})

test('a blocked location photo keeps the film and a usable map', async ({page}) => {
  const entry = catalog.find(s => s.placeView && !s.placeView.screenPosition && s.still)
  await page.route(entry.placeView.url, route => route.abort())
  await page.goto('/#scene/' + entry.id)
  await expect(page.locator('.on-screen')).toBeVisible()
  await expect(page.locator('.pair-place .locator')).toBeVisible()
  await expect(page.getByText('Slide to compare')).toHaveCount(0)
})

test('rights reports carry the scene and no private URL or image', async ({page}) => {
  await page.setViewportSize({width:320,height:680})
  await page.goto('/#scene/the-bridge-on-the-river-kwai')
  await page.getByText('Report a rights concern').click()
  await expect(page.getByRole('heading', {level:1})).toHaveText('Copyright & takedowns')
  const link = page.getByRole('link', {name:'Open the GitHub form'})
  const url = new URL(await link.getAttribute('href'))
  expect(url.origin + url.pathname).toBe('https://github.com/SuveenE/movie-scenes-irl/issues/new')
  expect(url.searchParams.get('template')).toBe('copyright.yml')
  expect(url.searchParams.get('guide')).toBe('The Bridge on the River Kwai (1957) · #scene/the-bridge-on-the-river-kwai')
  expect(url.searchParams.get('title')).toContain('The Bridge on the River Kwai')
  await page.getByText('Copy a notice').click()
  await expect(page.getByLabel('Rights notice')).toHaveValue(/#scene\/the-bridge-on-the-river-kwai/)
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320)
  await page.getByRole('link', {name:'Copyright & takedowns'}).click()
  await expect(link).toHaveAttribute('href', /new\?template=copyright.yml$/)
  await expect(page.getByRole('link', {name:'Scene index'})).toBeVisible()
})

test('a visitor can find a popular pose and keep a local record independently of bookmarks', async ({ page }) => {
  await page.setViewportSize({width: 390, height: 850})
  await page.goto('/')
  const label = page.locator('.map-pin.selected .callout')
  await expect(label).toHaveText('Philadelphia')
  expect((await label.boundingBox()).height).toBeLessThan(60)
  await expect(page.getByRole('link', {name:'Popular reshoots'})).toHaveCount(0)
  await page.getByRole('link', {name:'Explore', exact:true}).click()
  await page.getByRole('link', {name:'Popular reshoots'}).click()
  await expect(page.getByRole('listitem')).toHaveCount(catalog.filter(s => s.recreation).length)
  await page.getByRole('textbox').fill('phone call')
  if (bangkok.withheld?.includes('film')) {
    await expect(page.getByRole('listitem')).toHaveCount(0)
    await page.goto('/#scene/' + bangkok.id)
    await expect(page.getByText('Film image withheld.')).toBeVisible()
  } else {
    await expect(page.getByRole('listitem')).toHaveCount(1)
    const pose = page.waitForRequest('https://www.livingfilms.com/wp-content/uploads/2017/10/the-hangover-part-ii-movie-image-11.jpg', { timeout: 5000 })
    await page.getByRole('link', {name:/The Hangover Part II/}).click()
    await expect(page.getByRole('link', {name:'Open in Google Maps'})).toBeInViewport()
    await pose
    const film = page.locator('.pair-film[aria-busy=false]')
    await expect(film.getByRole('img', {name: /Phil.*Stu.*Alan/})).toBeInViewport()
    await expect(film.locator('canvas')).toHaveAttribute('height', '300')
    await expect(page.locator('.cue')).toHaveCount(0)
    await expect(film.getByText('Watch the pose at 0:12 in the clip')).toHaveAttribute('href', /^https:\/\/clip\.cafe\//)
  }
  await expect(page.locator('.shot-meta')).toContainText('Ease of recreation 2/5')
  await expect(page.getByRole('link', {name:'Venue rules'})).toHaveAttribute('href', bangkok.recreation.rules)
  await expect(page.getByRole('button', {name:'Match the shot'})).toHaveCount(0)
  await page.getByRole('button', {name:'Scene notes'}).click()
  await expect(page.getByRole('link', {name:'Why fans visit'})).toHaveAttribute('href', bangkok.recreation.source)
  await expect(page.getByRole('link', {name:'Popular reshoots'})).toBeVisible()
  await page.getByRole('button', {name:'Mark as recreated'}).click()
  await page.reload()
  await expect(page.getByRole('button', {name:'Recreated'})).toHaveAttribute('aria-pressed','true')
  await page.getByRole('link', {name:/Saved/}).first().click()
  await expect(page.locator('.scene-cards li')).toHaveCount(1)
  await expect(page.getByRole('link', {name:'Saved 0'})).toBeVisible()
  await page.getByText('The Hangover Part II').click()
  await page.getByRole('button', {name:'Recreated'}).click()
  await page.goBack()
  await expect(page.locator('.scene-cards li')).toHaveCount(0)
})

test('collection storage failures leave the current visit usable', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('Blocked') } })
  await page.goto('/#scene/rocky-1976')
  await page.getByRole('button', {name:'Mark as recreated'}).click()
  await expect(page.getByText(/Storage unavailable/)).toBeVisible()
  await page.getByRole('link', {name:/Saved/}).first().click()
  await expect(page.locator('.scene-cards li')).toContainText('Rocky')
})

test('plan a Chicago visit, save a stop and reopen just the local list', async ({page}) => {
  await page.setViewportSize({width: 320, height: 720})
  await page.goto('/#index')
  await page.getByRole('button', {name: 'Chicago'}).click()
  const chicago = catalog.filter(s => s.city === 'Chicago')
  const films = new Set(chicago.map(s => s.imdb))
  const rows = page.getByRole('listitem')
  await expect(page).toHaveTitle(/Filmed in Chicago/)
  await expect(page.locator('h1')).toContainText(`${films.size} films · ${chicago.length} scenes`)
  await expect(rows).toHaveCount(chicago.length)
  await expect(rows.first()).toContainText('The Dark Knight')
  await expect(rows.first()).toContainText('Batman')
  await expect(rows.first()).toContainText('The Joker waits at the corner')
  await expect(rows.first().locator('a')).toHaveAttribute('href', '#scene/the-dark-knight-2008-franklin')
  await expect(rows.nth(1)).toContainText('The Rookery Building')
  await expect(rows.nth(2)).toContainText('Ferris Bueller')
  for (const row of await rows.all()) await expect(row.getByRole('link')).toBeVisible()
  await expect(page.locator('main li a')).toHaveCount(chicago.length)
  await expect(page.getByRole('link', {name:'Chicago (2002)'})).toHaveAttribute('href', '#scene/chicago-2002')
  await expect(page.getByText(/Canada Life Building/)).toHaveCount(0)
  const save = page.getByRole('button', { name: 'Save The Dark Knight at Old Main Post Office' })
  await save.click()
  await page.reload()
  await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320)
  await expect(page.getByRole('button', { name: 'Unsave The Dark Knight at Old Main Post Office' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', {name: 'Saved here (1)'}).click()
  await expect(rows).toHaveCount(1)
  await rows.first().getByRole('link').click()
  await expect(page).toHaveURL(/#scene\/the-dark-knight-2008$/)
  await page.getByRole('link', {name: 'Films shot in Chicago, United States'}).click()
  await page.getByRole('button', {name: 'Filters', exact: true}).click()
  await page.getByRole('button', {name: /^Release decade/}).click()
  await page.getByRole('checkbox', {name: '2000s'}).check()
  await page.getByRole('button', {name: 'Done'}).click()
  await page.reload()
  await expect(page.locator('main li a')).toHaveCount(chicago.filter(s => s.year >= 2000 && s.year <= 2009).length)
  await expect(rows.first()).toContainText('The Dark Knight')
})

test('the globe and the index both recognize the Batman series in Chicago', async ({page}) => {
  await page.goto('/#globe/the-dark-knight-2008')
  await page.locator('.map-pin.selected').click()
  await page.getByLabel('Filter this area').fill('Batman Chicago')
  const picker = page.getByRole('dialog')
  await expect(picker).toContainText('The Dark Knight')
  await expect(picker).toContainText('Batman Begins')
  await expect(picker).not.toContainText('The Dark Knight Rises')
  await picker.getByLabel('Close').click()
  await page.getByRole('link', {name:'Films shot in Chicago, United States'}).click()
  const search = page.getByLabel('Search films and places')
  await search.fill('Batman Chicago')
  await expect(page.locator('h1')).toContainText('Chicago')
  await expect(page.locator('h1')).toContainText('3 films · 7 scenes')
  await expect(page.getByRole('listitem')).toHaveCount(7)
  await expect(page.locator('main li a')).toHaveCount(7)
  await expect(page.getByRole('link', {name:'Chicago (2002)'})).toHaveCount(0)
  await expect(page.getByText('The Dark Knight', {exact: true}).first()).toBeVisible()
  await expect(page.getByText('Batman Begins', {exact: true}).first()).toBeVisible()
  await expect(page.getByText('The Dark Knight Rises')).toHaveCount(0)
  await search.fill('What movies were filmed in Chicago?')
  await expect(page.locator('h1')).toContainText('Chicago')
  await page.getByRole('link', {name: 'Chicago (2002)'}).click()
  await expect(page.locator('.address')).toContainText('Toronto')
})

test('the station comparison displays only the upper film panel on the globe and in the guide', async ({page}) => {
  const station = catalog.find(s => s.id === 'the-batman-2022-adams-wabash')
  expect(station?.still?.url).toBeTruthy()
  await page.route(station.still.url, route => route.fulfill({
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="660"><rect width="800" height="660" fill="blue"/><rect width="800" height="320" fill="red"/></svg>',
  }))
  for (const view of ['globe', 'scene']) {
    await page.goto('/#' + view + '/' + station.id)
    const canvas = page.locator('canvas.on-screen')
    await expect(canvas).toHaveJSProperty('height', view === 'globe' ? 144 : 288)
    await expect(canvas).toHaveCSS('opacity', '1')
    const image = await canvas.screenshot()
    const center = await page.evaluate(async data => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + data
      await img.decode()
      const context = document.createElement('canvas').getContext('2d')
      context.drawImage(img, 0, 0, 10, 10)
      return [...context.getImageData(5, 7, 1, 1).data]
    }, image.toString('base64'))
    expect(center).toEqual([255, 0, 0, 255])
  }
})

test('a comparison shows licensed panels separately and leaves unverified panels on the source site', async ({page}) => {
  const comparisons = catalog.filter(s => s.placeView?.screenPosition)
  async function checkPanel(selector, color, maxWidth) {
    const panel = page.locator(selector + '[data-ready]')
    await expect(panel).toBeVisible()
    await expect(panel).toHaveCSS('opacity', '1')
    expect(await panel.evaluate(canvas => canvas.width)).toBeLessThanOrEqual(maxWidth)
    // Read a screenshot because cross-origin images taint their destination canvas.
    const sample = await page.evaluate(async png => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + png
      await image.decode()
      const ctx = document.createElement('canvas').getContext('2d')
      // Sample inside the picture. Letterboxing varies with the film aspect ratio.
      const x = Math.floor(image.width / 2)
      const y = Math.floor(image.height / 2)
      ctx.drawImage(image, x, y, 1, 1, 0, 0, 1, 1)
      return [...ctx.getImageData(0, 0, 1, 1).data]
    }, (await panel.screenshot()).toString('base64'))
    expect(sample[color]).toBeGreaterThan(240)
    expect(sample[2 - color]).toBeLessThan(15)
  }
  for (const position of ['top', 'bottom']) {
    const scene = comparisons.filter(s => s.still.screenPosition === position)
      .sort((a, b) => b.still.screenRatio - a.still.screenRatio)[0]
    if (!scene) continue
    await page.goto('/#globe/' + scene.id)
    await checkPanel('.preview-pair canvas.on-screen', 0, 360)
    await checkPanel('.preview-pair canvas.location-photo', 2, 360)
    await page.goto('/#scene/' + scene.id)
    await checkPanel('.pair-film canvas.on-screen', 0, 720)
    await checkPanel('.pair-place canvas.in-person', 2, 720)
    await expect(page.locator('.pair-label a')).toHaveCount(0)
  }
  const pairedLink = catalog.find(s => s.sourceOnly?.film?.reason === 'shared photo file')
  expect(pairedLink).toBeTruthy()
  await page.goto('/#globe/' + pairedLink.id)
  await expect(page.locator('.preview-pair .mat').first()).toHaveAttribute('href', pairedLink.sourceOnly.film.source)
  await expect(page.locator('.preview-pair .locator')).toBeVisible()
  await expect(page.locator('.preview-pair canvas, .preview-pair img')).toHaveCount(0)
  await page.goto('/#scene/' + pairedLink.id)
  await expect(page.locator('.pair-film .absent a')).toHaveAttribute('href', pairedLink.sourceOnly.film.source)
  await expect(page.locator('.pair-place figcaption a')).toHaveAttribute('href', pairedLink.sourceOnly.location.source)
  await expect(page.locator('.pair-place .locator')).toBeVisible()
  await expect(page.locator('.pair canvas, .pair img')).toHaveCount(0)
  await expect(page.getByText('Match the shot')).toHaveCount(0)
})

test('a separate film stays inline next to the map and photo source', async ({page}) => {
  const scene = catalog.find(s => s.still && s.sourceOnly?.location)
  const urls = []
  page.on('request', r => { if (r.resourceType() === 'image') urls.push(r.url()) })
  await page.goto('/#scene/' + scene.id)
  await expect(page.locator('.pair-film canvas[data-ready]')).toBeVisible()
  await expect(page.locator('.pair-place .locator')).toBeVisible()
  await expect(page.locator('.pair-place figcaption a')).toHaveAttribute('href', scene.sourceOnly.location.source)
  expect(urls).toEqual([scene.still.url])
})

test('rounded catalog totals leave filtered counts exact', async ({page}) => {
  await page.goto('/')
  const total = Math.floor(catalog.length / 1000) + ',000+'
  await expect(page.locator('.paging')).toContainText(total)
  await page.goto('/#index')
  await expect(page.locator('h1')).toContainText(total)
  await page.goto('/#index?q=Rocky+1976')
  await expect(page.locator('h1 .year')).toHaveText('1')
})

for (const width of [320, 390, 768, 1360]) {
  test(`coordinates, map and shot checklist work at ${width}px`, async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const rome = catalog.find(s => s.id === 'bonnie-and-clyde-italian-style-1983')
    test.skip(!!rome.withheld, 'This reference is withheld')
    await page.setViewportSize({width, height: 850})
    for (const [url, height] of [[rome.still.url, 384], [rome.placeView.url, 336]]) {
      await page.route(url, route => route.fulfill({
        contentType: 'image/svg+xml',
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="${height}"><rect width="500" height="${height}"/></svg>`,
      }))
    }
    await page.goto('/#scene/' + rome.id)
    const maps = page.getByRole('link', {name: 'Open in Google Maps'})
    const pin = page.getByRole('button', {name: 'Copy coordinates'})
    await expect(maps).toBeInViewport()
    await expect(pin).toBeInViewport()
    await expect(pin).toHaveText('41.8129°N 12.4746°E')
    await page.evaluate(() => document.fonts.ready)
    const linkBox = await maps.boundingBox()
    const pinBox = await pin.boundingBox()
    expect(pinBox.y).toBeGreaterThanOrEqual(linkBox.y + linkBox.height - 1)
    expect(pinBox.x + pinBox.width / 2).toBeGreaterThan(linkBox.x)
    expect(pinBox.x + pinBox.width).toBeLessThanOrEqual(linkBox.x + linkBox.width + 1)
    await pin.click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(rome.lat + ', ' + rome.lon)
    await expect(page.getByText('41.8129°N 12.4746°E')).toBeVisible()
    await expect(page.getByRole('button', {name: /^(Hide|Show) notes$/})).toHaveCount(0)
    await expect(page.locator('.pair .sketch, .pair .pencil')).toHaveCount(0)
    await expect(page.locator('.scene-map iframe')).toHaveCount(0)
    await page.getByRole('button', {name:'Show map'}).click()
    const embed = page.getByTitle(/^Map of /)
    await expect(embed).toBeVisible()
    await expect(page.getByText('41.8129°N 12.4746°E')).toHaveCount(1)
    const map = new URL(await embed.getAttribute('src'))
    expect(map.origin).toBe('https://www.openstreetmap.org')
    expect(map.searchParams.get('marker')).toBe(rome.lat + ',' + rome.lon)
    await page.getByRole('button', {name:'Hide map'}).click()
    await expect(embed).toHaveCount(0)

    for (const name of ['Enlarge film frame', 'Enlarge location photo']) {
      const trigger = page.getByRole('button', { name })
      const original = await trigger.evaluate(button => button.clientWidth)
      await trigger.click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.locator('.sketch, .pencil')).toHaveCount(0)
      await expect(dialog.locator('canvas')).toBeInViewport()
      expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
      const enlarged = await dialog.locator('canvas').evaluate(canvas => canvas.clientWidth)
      expect(enlarged).toBeGreaterThan(original)
      if (name === 'Enlarge film frame') {
        expect(enlarged).toBeLessThanOrEqual(720)
        await page.keyboard.press('Escape')
      } else {
        await dialog.getByRole('button', {name: 'Close image'}).click()
      }
      await expect(dialog).toHaveCount(0)
      await expect(trigger).toBeFocused()
    }

    const steps = page.locator('.steps button')
    await expect(steps).toHaveCount(3)
    await steps.nth(1).click()
    await expect(steps.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(steps.first()).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByRole('button',{name: 'Mark as recreated'})).toHaveAttribute('aria-pressed','false')
    const notes = page.getByRole('button', {name: 'Scene notes'})
    const credits = page.getByRole('button', {name: 'Credits & sources'})
    await expect(notes).toHaveAttribute('aria-expanded', 'false')
    await expect(credits).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('.reading p')).toBeHidden()
    await expect(page.locator('.film-credits')).toBeHidden()
    await expect(page.getByRole('link', {name: 'Report a rights concern'})).toHaveAttribute('href', '#copyright/' + rome.id)
    await expect(page.getByRole('link', {name: 'Suggest a correction'})).toBeVisible()
    await notes.click()
    await expect(page.locator('.reading p')).toBeInViewport()
    await expect(page.locator('.cue a')).toHaveAttribute('href', rome.cue.source)
    await expect(page.locator('.film-credits')).toBeHidden()
    await credits.click()
    await expect(notes).toHaveAttribute('aria-expanded', 'false')
    await expect(credits).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('.reading p')).toBeHidden()
    await expect(page.locator('.film-credits')).toBeInViewport()
    const sources = page.getByRole('region', {name: 'Credits & sources'})
    await expect(sources.getByRole('link', {name: /Movieloci.*Location.*Film frame/})).toHaveAttribute('href', rome.source)
    await expect(sources.getByRole('link', {name: /Wikipedia .French./})).toBeVisible()
    const urls = await sources.getByRole('link').evaluateAll(links => links.map(a => a.href))
    for (const url of rome.credits.sources) expect(urls).toContain(url)
    expect(urls.filter(url => url === rome.source)).toHaveLength(1)
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
    await sources.getByRole('link').first().press('Escape')
    await expect(credits).toBeFocused()
    await expect(sources).toBeHidden()
    await notes.press('Enter')
    await expect(notes).toHaveAttribute('aria-expanded', 'true')
    await expect(steps.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await page.goto('/#scene/rocky-1976')
    await expect(page.getByRole('heading',{level:1})).toContainText('Rocky')
    await expect(notes).toHaveAttribute('aria-expanded', 'false')
    await expect(steps.nth(1)).toHaveAttribute('aria-pressed', 'false')
  })
}

test('blocked clipboard access selects the coordinates for manual copying', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.goto('/#scene/rocky-1976')
  const copy = page.getByRole('button', { name: 'Copy coordinates' })
  await copy.click()
  const field = page.getByRole('textbox', { name: 'Latitude and longitude' })
  await expect(field).toBeFocused()
  expect(await field.evaluate(el => el.value.substring(el.selectionStart, el.selectionEnd))).toBe(rocky.lat + ', ' + rocky.lon)
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320)
  await field.press('Escape')
  await expect(copy).toBeVisible()
})

test('three-digit longitudes stay alongside the ease rating on narrow screens', async ({ page }) => {
  await page.goto('/#scene/hell-or-high-water-2016')
  const pin = page.getByRole('button', { name: 'Copy coordinates' })
  await expect(pin).toHaveText('34.4090°N 103.2054°W')
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 361, 375, 390, 476, 531]) {
    await page.setViewportSize({ width, height: 800 })
    const coords = await pin.boundingBox()
    const ease = await page.getByRole('img', { name: /Ease of recreation/ }).boundingBox()
    expect(coords.x, String(width)).toBeGreaterThan(ease.x + ease.width)
    expect(Math.abs(coords.y + coords.height / 2 - ease.y - ease.height / 2), String(width)).toBeLessThan(2)
  }
})

test.describe('mobile map controls', () => {
  test.use({ hasTouch: true, isMobile: true })
  test('tap the venue to open a map or follow the Google Maps link beside it', async ({ page }) => {
    for (const [width, id] of [[390, 'bonnie-and-clyde-italian-style-1983'], [320, 'bugonia-2025']]) {
      const scene = catalog.find(s => s.id === id)
      await page.setViewportSize({ width, height: 844 })
      await page.goto('/#scene/' + id)
      const venue = page.getByRole('button', { name: 'Show map for ' + scene.place })
      const maps = page.getByRole('link', { name: 'Open in Google Maps' })
      await expect(venue).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      expect(await venue.innerText()).toBe(scene.place)
      expect(await maps.innerText()).toBe('Google Maps')
      await expect(maps).toHaveAttribute('href', 'https://www.google.com/maps/search/?api=1&query=' + scene.lat + ',' + scene.lon)
      const left = await venue.boundingBox()
      const right = await maps.boundingBox()
      expect(left.height).toBeGreaterThanOrEqual(44)
      expect(right.height).toBeGreaterThanOrEqual(44)
      expect(left.x + left.width).toBeLessThan(right.x)
      expect(Math.abs(left.y - right.y)).toBeLessThan(1)
      expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
      await expect(page.locator('.scene-map iframe')).toHaveCount(0)
      await venue.tap()
      await expect(page.locator('.scene-map iframe')).toBeVisible()
      const hide = page.getByRole('button', { name: 'Hide map for ' + scene.place })
      await expect(hide).toHaveAttribute('aria-expanded', 'true')
      await hide.tap()
      await expect(page.locator('.scene-map iframe')).toHaveCount(0)
      await page.getByRole('link', {name: 'Films shot in ' + scene.city}).tap()
      await expect(page).toHaveURL(/#index/)
    }
  })
})
