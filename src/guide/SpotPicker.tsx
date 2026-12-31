import { useState } from 'react'
import type { Scene } from '../catalog'

// A fixed Web Mercator window around the venue. Neither edits nor clicks request more tiles.
const zoom = 18
const tiles = 2 ** zoom
const edge = 256
const world = edge * tiles
const width = 384
const height = 216
const deg = Math.PI / 180
const projectX = (lon: number) => world * (lon + 180) / 360
const projectY = (lat: number) => world * (1 - Math.asinh(Math.tan(lat * deg)) / Math.PI) / 2

export function SpotPicker({ scene }: { scene: Scene }) {
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [failed, fail] = useState(false)
  const left = projectX(scene.lon) - width / 2
  const top = projectY(scene.lat) - height / 2
  const visible = !failed && top >= 0 && top + height <= world
  const images = []
  if (visible) {
    for (let x = Math.floor(left / edge); x * edge < left + width; x++) {
      for (let y = Math.floor(top / edge); y * edge < top + height; y++) {
        const src = `https://tile.openstreetmap.org/${zoom}/${(x + tiles) % tiles}/${y}.png`
        images.push(<img key={src} src={src} alt="" referrerPolicy="origin" draggable={false} onError={() => fail(true)}
          style={{ left: (x * edge - left) / width * 100 + '%', top: (y * edge - top) / height * 100 + '%' }} />)
      }
    }
  }
  return <>
    <p>{visible ? 'Tap the map near the venue or enter decimal degrees.' : 'Map unavailable. Enter decimal degrees.'} Use a public viewpoint. We never read your GPS for this form.</p>
    {visible && <div>
      <div className="spot-map" role="img" aria-label={'Map centered on ' + scene.place}
        onClick={event => {
          const box = event.currentTarget.getBoundingClientRect()
          const x = left + width * (event.clientX - box.left) / box.width
          const y = top + height * (event.clientY - box.top) / box.height
          setLongitude((((x / world * 360) + 360) % 360 - 180).toFixed(6))
          setLatitude((Math.atan(Math.sinh(Math.PI * (1 - 2 * y / world))) / deg).toFixed(6))
        }}>
        {images}
        <span className="venue-dot" />
        {latitude && longitude && <span className="spot-dot" style={{
          left: (projectX(Number(longitude)) - left) / width * 100 + '%',
          top: (projectY(Number(latitude)) - top) / height * 100 + '%',
        }} />}
      </div>
      <div className="spot-caption">Blue marks the venue
        <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">© OpenStreetMap contributors</a>
      </div>
    </div>}
    <div className="spot-fields">
      <label>Latitude<input name="latitude" required type="number" min="-90" max="90" step="any"
        value={latitude} onChange={event => setLatitude(event.target.value)} /></label>
      <label>Longitude<input name="longitude" required type="number" min="-180" max="180" step="any"
        value={longitude} onChange={event => setLongitude(event.target.value)} /></label>
    </div>
  </>
}
