import { geoDistance, geoGraticule, geoOrthographic, geoPath } from 'd3-geo'
import type { GeoProjection } from 'd3-geo'
import type { Scene } from '../catalog'
import land from './land.json'

export type Point = [number, number]
export type View = { lon: number; lat: number; zoom: number }
export type Pin = { x: number; y: number; items: Scene[] }

const meridians = geoGraticule().step([20, 20])()
const continents: GeoJSON.MultiPolygon = { type: 'MultiPolygon', coordinates: land.coordinates }
const sphere = { type: 'Sphere' as const }

export function centered(scene: Scene, zoom = 1): View {
  const offset = Math.abs(scene.lat) < 58 ? 15 / zoom : 0
  return { lon: scene.lon + offset * .65, lat: scene.lat - offset * 1.4, zoom }
}

export function globeProjection(size: number, view: View) {
  return geoOrthographic().translate([size / 2, size / 2])
    .scale((size / 2 - 9) * view.zoom).rotate([-view.lon, -view.lat])
}

export function zoomAt(base: View, size: number, factor: number, from?: Point, to = from): View {
  const zoom = Math.max(1, Math.min(8, base.zoom * factor))
  if (!Number.isFinite(zoom)) return base
  if (!from || !to) return { ...base, zoom }
  if (zoom === base.zoom && from[0] === to[0] && from[1] === to[1]) return base

  const center = size / 2
  const project = globeProjection(size, base)
  const anchor = project.invert?.(from)
  if (!anchor || project.scale() <= 0 || Math.hypot(from[0] - center, from[1] - center) > project.scale()) {
    return { ...base, zoom }
  }

  const rad = Math.PI / 180
  const latitude = anchor[1] * rad
  const dx = to[0] - center
  const dy = center - to[1]
  const radius = Math.max(project.scale() * zoom / base.zoom, Math.hypot(dx, dy))
  const x = dx / radius
  const y = dy / radius
  const depth = Math.sqrt(Math.max(0, 1 - x * x - y * y))
  // Keep the same side of the pole when two longitudes project to the same x.
  const side = Math.sign(Math.cos((anchor[0] - base.lon) * rad))
  const untiltedDepth = side * Math.sqrt(Math.max(0, Math.cos(latitude) ** 2 - x * x))
  const lon = anchor[0] - Math.atan2(x, untiltedDepth) / rad
  const lat = (Math.atan2(Math.sin(latitude), untiltedDepth) - Math.atan2(y, depth)) / rad
  return { lon, lat: Math.max(-89, Math.min(89, lat)), zoom }
}

export function cluster(places: Scene[], size: number, view: View, project: GeoProjection): Pin[] {
  const groups: Pin[] = []
  for (const scene of places) {
    const coords: Point = [scene.lon, scene.lat]
    if (geoDistance(coords, [view.lon, view.lat]) >= Math.PI / 2) continue
    const p = project(coords)
    if (!p || p.some(n => n < 8 || n > size - 8)) continue
    const [x, y] = p
    const group = groups.find(g => Math.hypot(g.x - x, g.y - y) < 44)
    if (group) group.items.push(scene)
    else groups.push({ x, y, items: [scene] })
  }
  return groups
}

export function renderMap(canvas: HTMLCanvasElement, size: number, project: GeoProjection) {
  const ctx = canvas.getContext('2d')
  if (!ctx || size < 50) return
  const scale = Math.min(2, window.devicePixelRatio)
  const pixels = Math.round(size * scale)
  if (canvas.width !== pixels) canvas.width = canvas.height = pixels
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, size, size)
  const path = geoPath(project, ctx)
  const stroke = (shape: Parameters<typeof path>[0], color: string, width: number) => {
    ctx.beginPath()
    path(shape)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }
  ctx.save()
  ctx.beginPath()
  path(sphere)
  ctx.fillStyle = '#fffef9'
  ctx.fill()
  ctx.clip()
  stroke(meridians, '#b7bfbe', 0.55)
  ctx.save()
  ctx.beginPath()
  path(continents)
  ctx.clip()
  ctx.fillStyle = '#d3dfe1'
  ctx.fillRect(0, 0, size, size)
  ctx.strokeStyle = '#637e90'
  ctx.lineWidth = 0.7
  ctx.beginPath()
  const step = size < 400 ? 4 : 5
  for (let x = -size; x < size; x += step) {
    ctx.moveTo(x, size)
    ctx.lineTo(x + size, 0)
  }
  ctx.stroke()
  ctx.restore()
  stroke(continents, '#233e54', 1.1)
  ctx.restore()
  stroke(sphere, '#152438', 1.35)
  if (project.scale() > size / 2) return
  const radius = project.scale()
  const center = size / 2
  ctx.strokeStyle = '#657586'
  ctx.lineWidth = .75
  ctx.beginPath()
  for (let i = 0; i < 180; i++) {
    const a = Math.PI * i / 90
    const length = i % 5 ? 2 : 5
    for (const r of [radius + 2, radius + 2 + length]) {
      const x = center + r * Math.sin(a)
      const y = center + r * Math.cos(a)
      if (r === radius + 2) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
  }
  ctx.stroke()
}
