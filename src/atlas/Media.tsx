import { geoMercator, geoPath, geoGraticule } from 'd3-geo'
import { memo, useCallback, useId, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import ReferenceImage from '../guide/ReferenceImage'
import type { Listing, Scene } from '../catalog'
import land from './land.json'
import { angleLabels, sceneLink } from './discovery'

export function coordinates(s: Listing) {
  return `${Math.abs(s.lat).toFixed(4)}°${s.lat >= 0 ? 'N' : 'S'}  ${Math.abs(s.lon).toFixed(4)}°${s.lon >= 0 ? 'E' : 'W'}`
}

export const Locator = memo(function Locator({ scene, compact }: { scene: Listing; compact?: boolean }) {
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
    {!compact && <><rect x="156" y="161" width="288" height="36" fill="var(--paper)" />
    <text x="300" y="185" fontSize="18" fontFamily="monospace" textAnchor="middle" fill="currentColor">{coordinates(scene)}</text></>}
  </svg>
})

export function filmLabel(scene: Scene) {
  return scene.frame || scene.still?.kind === 'frame' ? 'Film frame' : 'Film still'
}

export function filmImage(scene: Scene) {
  return scene.frame ? '/frames/' + scene.frame.file : scene.still?.url
}

export function locationImage(scene: Scene) {
  return scene.photo ? '/places/' + scene.photo.file : scene.placeView?.url
}

export function LocationPhoto({ scene, src, alt, className, onFail, onReady }: {
  scene: Scene; src: string; alt: string; className: 'in-person' | 'location-photo'; onFail: () => void
  onReady?: (image: HTMLImageElement | HTMLCanvasElement) => void
}) {
  const photo = scene.placeView
  if (photo?.screenPosition) {
    return <ReferenceImage src={src} half alt={alt} className={className}
      screenPosition={photo.screenPosition} screenRatio={photo.screenRatio}
      maxWidth={className === 'in-person' ? 720 : 360} onFail={onFail} onReady={onReady} />
  }
  return <img src={src} alt={alt} className={className} onError={onFail} onLoad={event => {
    event.currentTarget.dataset.ready = 'true'
    onReady?.(event.currentTarget)
  }} />
}

export function Preview({ scene }: {scene: Scene}) {
  const [viewFailed, loseView] = useState(false)
  const onViewFail = useCallback(() => loseView(true), [])
  const [frame, setFrame] = useState<'loading' | 'ready' | 'failed'>('loading')
  const onReady = useCallback(() => setFrame('ready'), [])
  const onFail = useCallback(() => setFrame('failed'), [])
  const film = scene.frame || scene.still
  const still = filmImage(scene)
  const photo = scene.photo || scene.placeView
  const url = viewFailed ? undefined : locationImage(scene)
  const link = sceneLink(scene)
  const filmLink = scene.sourceOnly?.film
  const photoLink = scene.sourceOnly?.location
  const external = filmLink?.source || (scene.still?.linkedPreview ? scene.still.source : undefined)
  const label = scene.photo?.area ? 'Area photo' : 'Location photo'
  const angle = still && frame !== 'failed' && scene.angle ? angleLabels[scene.angle] : undefined
  return <div className="preview-pair">
    <figure>
      <a className="mat" href={external || link}
        target={external ? '_blank' : undefined} rel="noreferrer"
        aria-label={(filmLink ? 'Open film source for ' : external ? 'Watch excerpt from ' : 'Explore ') + scene.film}>
        {filmLink ? <span>View at source <ArrowUpRight /></span> : still && film && frame !== 'failed' ? <>
          <ReferenceImage src={still} alt={film.alt} half={!!scene.placeView?.screenPosition} screenRatio={scene.still?.screenRatio} screenPosition={scene.still?.screenPosition}
            maxWidth={360} onReady={onReady} onFail={onFail} />
          {frame === 'loading' && <span>Loading frame…</span>}
        </> : <span>{scene.withheld?.includes('film') ? 'Frame withheld' : 'Frame unavailable'}</span>}
      </a>
      <figcaption>
        {filmLink && <>Film source<small><span title={filmLink.credit}>{filmLink.credit}</span></small></>}
        {film && <a href={film.source} target="_blank" rel="noreferrer" title={film.credit}>
          {filmLabel(scene)} <ArrowUpRight />
        </a>}
        {film && <small><span title={film.credit}>{film.credit}</span></small>}
      </figcaption>
    </figure>
    <figure>
      <a className="mat" href={link} aria-label={'View ' + scene.place}>
        {photo && url ? <LocationPhoto scene={scene} className="location-photo" alt={photo.alt} src={url} onFail={onViewFail} />
          : <Locator scene={scene} />}
      </a>
      <figcaption>
        {photo && url ? <>
          <a href={photo.source} target="_blank" rel="noreferrer" title={label}>
            {angle || label} <ArrowUpRight />
          </a>
          <small>
            <span title={photo.credit}>{photo.credit}</span>
            {photo.licenseUrl && <> · <a href={photo.licenseUrl}>{photo.license}</a></>}
          </small>
        </> : photoLink ? <>
          <a href={photoLink.source} target="_blank" rel="noreferrer">Photo source <ArrowUpRight /></a>
          <small>Map · Natural Earth</small>
        </> : <>Regional map<small>Natural Earth</small></>}
      </figcaption>
    </figure>
  </div>
}
