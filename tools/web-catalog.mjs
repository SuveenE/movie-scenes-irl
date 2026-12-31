import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createSearch } from '../src/catalog/search.ts'

const pageSize = 48

export function webCatalog(catalog, featured) {
  const first = new Set(featured)
  const pages = []
  const listings = catalog.map(scene => {
    const { id, film, year, imdb, city, country, place, lat, lon, ease, angle, recreation, filesOnly, withheld } = scene
    const thumbnail = scene.photo ? '/places/' + scene.photo.file
      : scene.placeView?.screenPosition ? undefined : scene.placeView?.url
    const hasFrame = Boolean(scene.frame || scene.still?.kind === 'frame')
    const quick = hasFrame && !filesOnly && !scene.still?.linkedPreview && ease >= 4 &&
      Boolean(scene.photo || scene.placeView) && (angle === 'aligned' || angle === 'similar')
    if (!first.has(id)) {
      if (!pages.length || pages.at(-1).length === pageSize) pages.push([])
      pages.at(-1).push(scene)
    }
    return {
      id, film, year, imdb, city, country, place, lat, lon, ease, angle, recreation, filesOnly, withheld,
      scene: scene.scene, thumbnail, hasFrame, quick: quick || undefined, page: first.has(id) ? undefined : pages.length - 1,
    }
  })
  return { listings, initial: catalog.filter(s => first.has(s.id)), pages }
}

export function writeWebCatalog(catalog, featured) {
  const dir = 'src/catalog/web.generated'
  mkdirSync(dir, { recursive: true })
  const { listings, initial, pages } = webCatalog(catalog, featured)
  const { destination } = createSearch(listings)
  const ambiguousCities = [...new Set(listings.map(s => s.city))].filter(city => !destination(city))
  writeFileSync(join(dir, 'index.json'), JSON.stringify({ listings, initial, ambiguousCities }))
  const imports = pages.map((rows, i) => {
    writeFileSync(join(dir, `scenes-${i}.json`), JSON.stringify(rows))
    return `  () => import('./scenes-${i}.json'),`
  })
  writeFileSync(join(dir, 'pages.ts'), `export const loadPages: (() => Promise<{ default: unknown }>)[] = [\n${imports.join('\n')}\n]\n`)
}
