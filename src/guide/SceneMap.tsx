import { useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, Copy, Map as MapIcon } from 'lucide-react'
import type { Scene } from '../catalog'
import { coordinates } from '../atlas/Media'

export function MapActions({ scene, open, onToggle }: { scene: Scene; open: boolean; onToggle: () => void }) {
  const url = `https://www.google.com/maps/search/?api=1&query=${scene.lat},${scene.lon}`
  return <div className="map-actions">
    <button className="map-toggle" onClick={onToggle} aria-expanded={open} aria-controls="scene-map">
      <MapIcon /> {open ? 'Hide map' : 'Show map'} <ChevronDown />
    </button>
    <a className="action" href={url} target="_blank" rel="noreferrer">Open in Google Maps <ArrowUpRight /></a>
  </div>
}

export function SceneMap({ scene }: { scene: Scene }) {
  const [copied, setCopied] = useState(false)
  const { lat, lon } = scene
  const pad = scene.photo?.area || scene.ease === 1 ? .05 : .004
  const width = 2 * pad / Math.max(.1, Math.cos(lat * Math.PI / 180))
  const bbox = [lon - width, lat - pad, lon + width, lat + pad].join(',')
  const query = new URLSearchParams({ bbox, marker: `${lat},${lon}`, layer: 'mapnik' })
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${lat}, ${lon}`)
      setCopied(true)
    } catch {
      window.prompt('Copy coordinates', `${lat}, ${lon}`)
    }
  }
  return <section className="scene-map" aria-label="Location map">
    <iframe title={`Map of ${scene.place}, ${scene.city}`}
      src={`https://www.openstreetmap.org/export/embed.html?${query}`} referrerPolicy="no-referrer" />
    <div>
      <button onClick={copy} aria-label={copied ? 'Coordinates copied' : 'Copy coordinates'}>
        {copied ? <Check /> : <Copy />} {copied ? 'Copied' : coordinates(scene)}
      </button>
      <span>Approximate pin · The exact camera position is unverified.</span>
    </div>
  </section>
}
