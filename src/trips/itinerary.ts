import type { Listing } from '../catalog/schema'
import { walks } from './walks.ts'

export const maxStops = 12
export function planLink(items: Listing[]) {
  return '#trip/plan?stops=' + items.map(s => encodeURIComponent(s.id)).join(',')
}

export function readTrip(hash: string, catalog: Map<string, Listing>) {
  const [path, query, extra] = hash.split('?')
  const params = new URLSearchParams(query)
  const walk = walks.find(w => '#trip/' + w.slug === path)
  const custom = path === '#trip/plan'
  if (extra !== undefined || (!walk && !custom)) return
  if (params.getAll('stops').length !== Number(custom) || params.getAll('stop').length > 1) return
  const ids = walk ? walk.stops.map(s => s.id) : params.get('stops')!.split(',')
  if (ids.length > maxStops || new Set(ids).size !== ids.length || ids.some(id => !catalog.has(id))) return
  const items = ids.map(id => catalog.get(id)!)
  const stop = params.get('stop') ?? '1'
  const active = Number(stop) - 1
  if (!/^[1-9]\d*$/.test(stop) || active >= items.length) return
  const link = walk ? '#trip/' + walk.slug : planLink(items)
  return { items, active, walk, link }
}

export function stopLink(link: string, index: number) {
  return index ? link + (link.includes('?') ? '&' : '?') + 'stop=' + (index + 1) : link
}

function coordinates(s: Listing) {
  return s.lat + ',' + s.lon
}

// Google Maps supports three intermediate waypoints on mobile browsers.
// Adjacent sections share a stop so no leg disappears at the boundary.
export function directions(items: Listing[], walking: boolean) {
  const legs = []
  for (let i = 0; i < items.length - 1; i += 4) {
    const section = items.slice(i, i + 5)
    const params = new URLSearchParams({
      api: '1', origin: coordinates(section[0]), destination: coordinates(section.at(-1)!),
    })
    if (walking) params.set('travelmode', 'walking')
    if (section.length > 2) params.set('waypoints', section.slice(1, -1).map(coordinates).join('|'))
    legs.push({ from: i + 1, to: i + section.length, href: 'https://www.google.com/maps/dir/?' + params })
  }
  return legs
}
