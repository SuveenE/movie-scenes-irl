import { scenes } from '../catalog'
import type { Scene } from '../catalog'

// Outdoor compositions you can frame from a public path or square with a phone.
const easyShots = new Set([
  'rocky-1976', 'rocky-ii-1979', 'tears-of-steel', 'the-matrix-1999',
  'home-alone-2-lost-in-new-york-1992', 'spider-man-2002', 'spider-man-homecoming-2017',
  'harry-potter-and-the-half-blood-prince-2009', '28-days-later-2002',
  'the-devil-wears-prada-2006', 'amelie-2001', 'roman-holiday-1953',
])
export const isEasyShot = (scene: Scene) => easyShots.has(scene.id) && !scene.filesOnly && !scene.withheld?.length

const featured = ['rocky-1976', 'tears-of-steel', 'crazy-rich-asians', 'the-bridge-on-the-river-kwai', 'the-hangover-part-ii', 'amelie-2001', 'equals', '28-days-later-2002']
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
    easyOnly: params.get('easy') === '1',
    framesOnly: params.get('frames') === '1',
    query: params.get('q') || '',
  }
}
