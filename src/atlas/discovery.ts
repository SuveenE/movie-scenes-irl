import { scenes } from '../catalog'
import type { Scene } from '../catalog'

export const decades = [...new Set(scenes.map(s => s.year - s.year % 10))].sort((a, b) => b - a)

export type Filters = {
  query: string
  framesOnly: boolean
  ease: number | 'easy' | undefined
  decade: number | undefined
}

export function readFilters(params: URLSearchParams): Filters {
  const ease = Number(params.get('ease'))
  const decade = Number(params.get('decade'))
  return {
    query: params.get('q') ?? '',
    framesOnly: params.get('frames') === '1',
    ease: [1, 2, 3, 4, 5].includes(ease) ? ease : params.get('easy') === '1' ? 'easy' : undefined,
    decade: decades.includes(decade) ? decade : undefined,
  }
}

export function filterParams({ query, framesOnly, ease, decade }: Filters) {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (framesOnly) params.set('frames', '1')
  if (ease === 'easy') params.set('easy', '1')
  else if (ease) params.set('ease', String(ease))
  if (decade) params.set('decade', String(decade))
  return params
}

export const isEasyShot = (scene: Scene) => (scene.ease ?? 0) >= 4 && !scene.filesOnly && !scene.withheld?.length

const featured = ['rocky-1976', 'the-hangover-part-ii', 'la-la-land-cathys-corner', 'the-sound-of-music-mirabell-steps', 'good-will-hunting-1997', 'joker-2019', 'tears-of-steel', 'crazy-rich-asians', 'the-bridge-on-the-river-kwai', 'amelie-2001', 'equals', '28-days-later-2002']
const byId = new Map(scenes.map(s => [s.id, s]))
export const sequence = Array.from(new Set([...featured.flatMap(id => byId.get(id) ?? []), ...scenes]))
export const alphabetical = [...scenes].sort((a, b) => a.film.localeCompare(b.film, 'en'))
export const countries = new Set(scenes.map(s => s.country))
export const region = (scene: Scene) => [...new Set([scene.city, scene.country])].join(', ')
export const location = (scene: Scene) => [scene.place, region(scene)].join(' · ')
export const sceneLink = (scene: Scene) => '#scene/' + scene.id
export const globeLink = (scene: Scene) => '#globe/' + scene.id
export const github = 'https://github.com/SuveenE/movie-scenes-irl'
export const newScene = github + '/issues/new?template=scene.yml'
export function route(hash: string) {
  const [path, query] = hash.slice(1).split('?')
  const [view, id] = path.split('/')
  const params = new URLSearchParams(query)
  const match = byId.get(id)
  return {
    report: view === 'copyright' ? match : undefined,
    view: view === 'copyright' ? 'copyright' : view === 'add' ? 'add' : view === 'scene' ? match ? 'scene' : 'missing' : view === 'saved' || view === 'index' ? view : 'globe',
    scene: match ?? sequence[0],
    popular: view === 'index' && params.get('popular') === '1',
    done: view === 'saved' && params.get('done') === '1',
    filters: readFilters(params),
  }
}
