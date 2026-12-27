import { destination, scenes } from '../catalog'
import type { Scene } from '../catalog'
import { chartLimits, easeOrders, type Filters } from '../catalog/filters'
export type { Filters }

export const angleLabels = {
  aligned: 'Matching angle',
  similar: 'Similar angle',
  different: 'Different angle',
  context: 'Location only',
} satisfies Record<NonNullable<Scene['angle']>, string>

export const decades = [...new Set(scenes.map(s => s.year - s.year % 10))].sort((a, b) => b - a)

export const scores = [5, 4, 3, 2, 1]
export const angles = Object.keys(angleLabels) as Array<keyof typeof angleLabels>

export function readFilters(params: URLSearchParams): Filters {
  function selected<T extends number | string>(key: string, options: T[]) {
    const values = params.getAll(key)
    return options.filter(option => values.includes(String(option)))
  }
  const ease = selected('ease', scores)
  return {
    query: params.get('q') ?? '',
    sort: easeOrders.find(key => key === params.get('sort')),
    framesOnly: params.get('frames') === '1',
    ease: !ease.length && params.get('easy') === '1' ? 'easy' : ease,
    decade: selected('decade', decades),
    angle: selected('angle', angles),
    imdb: chartLimits.find(limit => String(limit) === params.get('imdb')),
  }
}

export function filterParams({ query, sort, framesOnly, ease, decade, angle, imdb }: Filters) {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (framesOnly) params.set('frames', '1')
  if (ease === 'easy') params.set('easy', '1')
  else for (const score of ease) params.append('ease', String(score))
  for (const year of decade) params.append('decade', String(year))
  for (const key of angle) params.append('angle', key)
  if (sort) params.set('sort', sort)
  if (imdb) params.set('imdb', String(imdb))
  return params
}

const featured = ['rocky-1976', 'the-hangover-part-ii', 'la-la-land-cathys-corner', 'the-sound-of-music-mirabell-steps', 'good-will-hunting-1997', 'joker-2019', 'tears-of-steel', 'crazy-rich-asians', 'the-bridge-on-the-river-kwai', 'amelie-2001', 'equals', '28-days-later-2002']
const byId = new Map(scenes.map(s => [s.id, s]))
export const sequence = Array.from(new Set([...featured.flatMap(id => byId.get(id) ?? []), ...scenes]))
export const sceneTotal = scenes.length >= 1000 ? Math.floor(scenes.length / 1000) + ',000+' : String(scenes.length)
export const alphabetical = [...scenes].sort((a, b) => a.film.localeCompare(b.film, 'en'))
export const region = (scene: Scene) => [...new Set([scene.city, scene.country])].join(', ')
export function cityLink(scene: Scene) {
  const q = destination(scene.city) ? scene.city : region(scene)
  return '#index?' + new URLSearchParams({ q })
}

const cityHighlights = [...featured, 'the-dark-knight-2008', 'batman-begins-2005',
  'the-batman-2022-adams-wabash', 'ferris-bueller-s-day-off-1986', 'home-alone-2-rookery-building-1992',
  'the-blues-brothers-1980', 'the-untouchables-1987']

export function cityFilms(results: Scene[], preserveOrder = false) {
  const films = new Map<string, Scene[]>()
  for (const scene of results) {
    const key = scene.imdb ?? scene.film + '|' + scene.year
    const group = films.get(key)
    if (group) group.push(scene)
    else films.set(key, [scene])
  }
  const priority = (scene: Scene) => {
    const pick = cityHighlights.indexOf(scene.id)
    return pick >= 0 ? pick : cityHighlights.length + 5 - (scene.ease ?? 0)
  }
  const groups = [...films.values()]
  if (preserveOrder) return groups
  for (const group of groups) group.sort((a, b) => priority(a) - priority(b))
  return groups.sort((a, b) => priority(a[0]) - priority(b[0]))
}

export const location = (scene: Scene) => [scene.place, region(scene)].join(' · ')
export const sceneLink = (scene: Scene) => '#scene/' + scene.id
export const globeLink = (scene: Scene) => '#globe/' + scene.id
export { github, newScene } from '../catalog/research'
export function route(hash: string) {
  const [path, query] = hash.slice(1).split('?')
  const [name, id] = path.split('/')
  const view = name === 'explore' ? 'index' : name
  const params = new URLSearchParams(query)
  const match = byId.get(id)
  return {
    report: view === 'copyright' ? match : undefined,
    view: view === 'copyright' ? 'copyright' : view === 'add' ? 'add' : view === 'scene' ? match ? 'scene' : 'missing' : view === 'saved' || view === 'index' || view === 'developer' ? view : 'globe',
    scene: match ?? sequence[0],
    popular: view === 'index' && params.get('popular') === '1' && params.get('missing') !== '1',
    research: view === 'index' && params.get('missing') === '1',
    done: view === 'saved' && params.get('done') === '1',
    filters: readFilters(params),
  }
}
