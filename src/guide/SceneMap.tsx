import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, Copy, Map as MapIcon, MapPin } from 'lucide-react'
import type { Scene } from '../catalog'
import { coordinates } from '../atlas/Media'

export function MapActions({ scene, open, onToggle }: { scene: Scene; open: boolean; onToggle: () => void }) {
  const url = `https://www.google.com/maps/search/?api=1&query=${scene.lat},${scene.lon}`
  const label = open ? 'Hide map' : 'Show map'
  return <div className="map-actions">
    <button className="map-toggle" onClick={onToggle} aria-expanded={open} aria-controls="scene-map"
      aria-label={label + ' for ' + scene.place} title={label}>
      <span className="map-label"><MapIcon />{label}</span>
      <span className="map-place"><MapPin />{scene.place}</span>
      <ChevronDown />
    </button>
    <a className="action" href={url} aria-label="Open in Google Maps" target="_blank" rel="noreferrer">
      <span><span className="map-prefix">Open in </span>Google Maps</span><ArrowUpRight />
    </a>
  </div>
}

export function CameraSpot({ spot }: { spot: NonNullable<Scene['cameraSpot']> }) {
  const href = `https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lon}`
  const directions = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
  return <div className="camera-spot">
    <a href={href} target="_blank" rel="noreferrer">Camera spot <ArrowUpRight /></a>
    <span>{spot.note}{spot.heading != null && ` Face ${directions[Math.round(spot.heading / 45) % 8]} (${spot.heading}°).`}</span>
    <a className="spot-source" href={spot.source} target="_blank" rel="noreferrer">Source checked {spot.verifiedOn}</a>
  </div>
}

export function CopyCoordinates({ scene }: { scene: Scene }) {
  const { lat, lon } = scene
  const value = `${lat}, ${lon}`
  const [status, setStatus] = useState<'ready' | 'copied' | 'manual'>('ready')
  useEffect(() => {
    if (status !== 'copied') return
    const timer = window.setTimeout(() => setStatus('ready'), 2000)
    return () => window.clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }

  if (status === 'manual') return <input className="coordinates" aria-label="Latitude and longitude"
    readOnly autoFocus value={value} onFocus={e => e.currentTarget.select()} onBlur={() => setStatus('ready')}
    onKeyDown={e => { if (e.key === 'Escape') e.currentTarget.blur() }} />

  const label = status === 'copied' ? 'Coordinates copied' : 'Copy coordinates'
  return <button className="coordinates" onClick={copy} aria-label={label} aria-description={value} title={label}>
    {coordinates(scene)}{status === 'copied' ? <Check /> : <Copy />}
  </button>
}

export function SceneMap({ scene }: { scene: Scene }) {
  const { lat, lon } = scene
  const pad = scene.photo?.area || scene.ease === 1 ? .05 : .004
  const width = 2 * pad / Math.max(.1, Math.cos(lat * Math.PI / 180))
  const bbox = [lon - width, lat - pad, lon + width, lat + pad].join(',')
  const query = new URLSearchParams({ bbox, marker: `${lat},${lon}`, layer: 'mapnik' })
  return <section className="scene-map" aria-label="Location map">
    <iframe title={`Map of ${scene.place}, ${scene.city}`}
      src={`https://www.openstreetmap.org/export/embed.html?${query}`} referrerPolicy="no-referrer" />
    <p>{scene.cameraSpot ? 'This pin marks the venue. Use the camera spot for framing.' :
      'Approximate pin · The exact camera position is unverified.'}</p>
  </section>
}
