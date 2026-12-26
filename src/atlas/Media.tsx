import { geoMercator, geoPath, geoGraticule } from 'd3-geo'
import { useId, useState } from 'react'
import type { Scene } from '../catalog'
import land from './land.json'
import { sceneLink } from './discovery'

export function coordinates(s: Scene) {
  return `${Math.abs(s.lat).toFixed(4)}°${s.lat >= 0 ? 'N' : 'S'}  ${Math.abs(s.lon).toFixed(4)}°${s.lon >= 0 ? 'E' : 'W'}`
}

export function Locator({ scene }: { scene: Scene }) {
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

export function filmLabel(scene: Scene) {
  return scene.frame || scene.still?.kind === 'frame' ? 'Film frame' : 'Film still'
}

export function filmImage(scene: Scene) {
  return scene.frame ? '/frames/' + scene.frame.file : scene.still?.url
}

export function locationImage(scene: Scene) {
  return scene.photo ? '/places/' + scene.photo.file : scene.placeView?.url
}

export function Preview({ scene }: {scene: Scene}) {
  const [location, switchView] = useState(false)
  const [lostFilm, hideFilm] = useState(false)
  const [lostPhoto, hidePhoto] = useState(false)
  const film = lostFilm ? undefined : filmImage(scene)
  const place = lostPhoto ? undefined : locationImage(scene)
  const onScreen = film && !(location && place)
  const photo = scene.photo || scene.placeView
  const media = onScreen ? scene.frame || scene.still : photo
  const url = onScreen ? film : place
  const caption = onScreen ? filmLabel(scene) : place ? (scene.photo?.area ? 'Area photo' : 'Location photo') : 'Regional map'
  return <>
    <a className="mat" href={sceneLink(scene)} aria-label={'Explore ' + scene.film}>
      {media && url ? <img className={onScreen ? 'film-frame' : 'location-photo'} key={url}
        alt={media.alt} src={url} onError={() => onScreen ? hideFilm(true) : hidePhoto(true)} /> : <Locator scene={scene} />}
    </a>
    <div className="metadata">
      {film && place ? <div className="preview-choice">
        <button aria-pressed={!!onScreen} onClick={() => switchView(false)}>Film</button>
        <button aria-pressed={!onScreen} onClick={() => switchView(true)}>Location</button>
      </div> : <span>{caption}</span>}
      {media && url ? <span>
        <a href={media.source} target="_blank" rel="noreferrer">{media.credit}</a>
        {onScreen && scene.frame && <> · <a href={scene.frame.license}>License</a></>}
        {!onScreen && photo?.licenseUrl && <> · <a href={photo.licenseUrl}>{photo.license}</a></>}
      </span> : <span>Natural Earth</span>}
    </div>
  </>
}
