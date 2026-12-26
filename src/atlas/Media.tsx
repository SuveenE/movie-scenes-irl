import { geoMercator, geoPath, geoGraticule } from 'd3-geo'
import { useId } from 'react'
import type { Scene } from '../catalog'
import land from './land.json'

export function coordinates(s: Scene) {
  return `${Math.abs(s.lat).toFixed(4)}°${s.lat >= 0 ? 'N' : 'S'}  ${Math.abs(s.lon).toFixed(4)}°${s.lon >= 0 ? 'E' : 'W'}`
}

function Locator({ scene }: { scene: Scene }) {
  const hatch = useId()
  const map = geoMercator().rotate([-scene.lon, 0]).center([0, scene.lat]).translate([300, 125])
    .clipExtent([[0, 0], [600, 250]]).scale(600)
  const draw = geoPath(map)
  const ground = draw({ type: 'MultiPolygon', coordinates: land.coordinates })
  return <svg className="locator" viewBox="0 0 600 250" role="img" aria-label={`Regional map centered on ${scene.city}`}>
    <defs><pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse">
      <path d="M0,6L6,0" stroke="#536e83" strokeWidth="0.8" />
    </pattern></defs>
    <path d={ground || ''} fill="#dae2e4" />
    <path d={ground || ''} fill={`url(#${hatch})`} stroke="#29465a" />
    <path d={draw(geoGraticule().step([5, 5])()) || ''} fill="none" stroke="#627d8b" strokeOpacity=".36" />
    <path d="M300 0V250M0 125H600" stroke="#344762" strokeDasharray="4 4" />
    <circle cx="300" cy="125" r="17" fill="#fffef9" stroke="#1a3140" />
    <circle cx="300" cy="125" r="9" fill="var(--accent)" />
    <rect x="156" y="161" width="288" height="36" fill="var(--paper)" />
    <text x="300" y="185" fontSize="18" fontFamily="monospace" textAnchor="middle" fill="currentColor">{coordinates(scene)}</text>
  </svg>
}

export function Media({ scene }: { scene: Scene }) {
  const { frame, photo } = scene
  if (frame) return <img className="film-frame" src={'/frames/' + frame.file} alt={frame.alt} />
  if (photo) return <img className="location-photo" src={`/places/${photo.file}`} alt={photo.alt} />
  return <Locator scene={scene} />
}

export const mediaLabel = (scene: Scene) => scene.frame ? 'Film frame' : scene.photo ? scene.photo.area ? 'Area photo' : 'Location photo' : 'Regional map'

export function Credit({scene}: {scene: Scene}) {
  if (scene.frame) return <span>
    <a href={scene.frame.source}>{scene.frame.credit}</a> · <a href={scene.frame.license}>License</a>
  </span>
  const p = scene.photo
  if (!p) return <span>Natural Earth</span>
  return <span>
    <a href={p.source}>{p.credit}</a> · <a href={p.licenseUrl}>{p.license}</a>
  </span>
}
