import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { createSearch, normalize } from '../src/catalog/search.ts'
import { walks } from '../src/trips/walks.ts'

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const link = (path, label) => `<a href="${escape(path)}">${escape(label)}</a>`
const style = `<style>
.directory-page{max-width:66rem;margin:auto;padding:clamp(20px,5vw,60px);overflow-wrap:anywhere}
.directory-page h1{margin:28px 0 18px}.directory-page h2{font-size:24px;margin:26px 0 6px}
.directory-page a:not(.brand){color:var(--accent);text-decoration:underline;text-underline-offset:4px}
.directory-page section{border-top:1px solid var(--rule);margin-top:22px}
.directory-page section div{display:flex;flex-wrap:wrap;gap:0 20px}
.directory-page section a{display:inline-block;padding:10px 0}
.directory-page li{margin:20px 0}.directory-page small{display:block;margin-top:24px}
</style>`

export function cityGroups(catalog) {
  const { destination } = createSearch(catalog)
  const groups = new Map()
  for (const scene of catalog) {
    const q = destination(scene.city) ? scene.city : scene.city + ', ' + scene.country
    const place = destination(q)
    assert.equal(place?.country, scene.country, 'Check city search for ' + q)
    const slug = normalize(destination(place.city) ? place.city : q).replaceAll(' ', '-')
    assert.ok(slug)
    if (!groups.has(slug)) groups.set(slug, { ...place, q, slug, items: [] })
    const group = groups.get(slug)
    assert.equal(group.country, scene.country)
    group.items.push(scene)
  }
  return [...groups.values()].sort((a, b) => a.country.localeCompare(b.country, 'en') || a.city.localeCompare(b.city, 'en'))
}

function details(items) {
  return '<ol>' + items.map(s => `<li>${link('/#scene/' + s.id, s.film + ' (' + s.year + ')')} · ${escape(s.place)}
    <p>${escape(s.scene)}</p><p>${escape(s.hint ?? s.description)}</p>
    ${s.caution ? '<p>' + escape(s.caution) + '</p>' : ''}
    ${link('https://www.google.com/maps/search/?api=1&query=' + s.lat + ',' + s.lon, 'Venue map')}</li>`).join('') + '</ol>'
}

export function destinations(template, origin, catalog) {
  const urls = [origin]
  const base = template.replace(/<noscript>[\s\S]+?<\/noscript>/, '')
  assert.ok(base.includes('<div id="root"></div>'))
  function publish(path, title, description, body, route, photo) {
    const url = origin + encodeURI(path)
    const heading = escape(title + ' | Movie Scenes IRL')
    const summary = escape(description)
    const card = photo ? `<meta property="og:image" content="${origin}places/${photo.file}">
      <meta property="og:image:alt" content="${escape(photo.alt + ' · ' + photo.credit + ' · ' + photo.license)}">
      <meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'
    const tags = `<title>${heading}</title>
      <link rel="canonical" href="${url}">
      <meta name="description" content="${summary}">
      <meta property="og:type" content="website">
      <meta property="og:title" content="${heading}">
      <meta property="og:url" content="${url}">
      <meta property="og:description" content="${summary}">
      ${card}${style}`
    const preview = photo ? `<small>Preview photo · ${link(photo.source, photo.credit)} · ${link(photo.licenseUrl, photo.license)} · WebP copy</small>` : ''
    const content = `<div id="root" data-initial-route="${escape(route ?? '')}"><main class="directory-page">
      <a class="brand" href="/">Movie Scenes <em>irl</em></a>
      <h1>${escape(title)}</h1><p>${summary}</p>${body}${preview}</main></div>`
    const html = base.replace('<title>Movie Scenes IRL</title>', () => tags).replace('<div id="root"></div>', () => content)
    mkdirSync('dist/' + path, { recursive: true })
    writeFileSync('dist/' + path + 'index.html', route ? html : html.replace(/<script [^>]+><\/script>/g, ''))
    urls.push(url)
  }

  const groups = cityGroups(catalog)
  const countries = new Map()
  for (const { city, country, slug, q, items } of groups) {
    const walk = walks.find(w => w.city === city && w.country === country)
    const path = 'cities/' + slug + '/'
    if (!countries.has(country)) countries.set(country, [])
    countries.get(country).push(link('/' + encodeURI(path), city + ' (' + items.length + ')'))
    const first = items[0]
    const info = items.length === 1 ? first.film + ' at ' + first.place + '. ' + first.scene
      : `Find ${items.length} scenes in ${city}, ${country}. Start with ${first.film} at ${first.place}.`
    const walkLink = walk ? link('/walks/' + walk.slug + '/', city + ' film walk') + ' · ' : ''
    publish(path, 'Filmed in ' + city, info, walkLink + link('/cities/', 'All cities') + details(items),
      '#index?' + new URLSearchParams({ q }), items.find(s => s.photo)?.photo)
    if (walk) {
      const stops = walk.stops.map(stop => items.find(s => s.id === stop.id))
      assert.ok(stops.every(Boolean), 'Check walk stops for ' + city)
      const image = items.find(s => s.id === walk.preview)
      publish('walks/' + walk.slug + '/', city + ' film walk',
        walk.area + ' · ' + stops.map(s => s.film).join(' → ') + '. Suggested route. Check access before visiting.',
        link('/' + encodeURI(path), 'All scenes in ' + city) + details(stops), '#trip/' + walk.slug, image?.photo)
    }
  }
  assert.ok(walks.every(w => urls.includes(origin + 'walks/' + w.slug + '/')))
  const index = [...countries].map(([name, entries]) =>
    `<section><h2>${escape(name)}</h2><div>${entries.join('')}</div></section>`).join('')
  publish('cities/', 'Film locations by city', 'Choose a destination to see the scenes filmed there.',
    '<section><h2>Film walks</h2><div>' + walks.map(w => link('/walks/' + w.slug + '/', w.city + ' · ' + w.area)).join('') + '</div></section>' + index)
  writeFileSync('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map(url => '<url><loc>' + escape(url) + '</loc></url>').join('\n') + '</urlset>')
  writeFileSync('dist/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + 'sitemap.xml\n')
}
