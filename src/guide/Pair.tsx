import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowLeftRight, ArrowUpRight, Camera, Clapperboard, Columns2, ImageOff, Maximize2 } from 'lucide-react'
import type { Scene } from '../catalog'
import { filmImage, filmLabel, locationImage, Locator } from '../atlas/Media'
import FilmReference from './FilmReference'
import './pair.css'

type Props = {
  scene: Scene
  focused: number
  focus: (index: number) => void
  reference?: HTMLCanvasElement
  onReady: (canvas: HTMLCanvasElement) => void
  failed: boolean
  onFail: () => void
}

function Label({ film, label, image }: {film?: boolean; label: string; image?: string}) {
  return <div className="pair-label">
    {film ? <Clapperboard /> : <Camera />}
    {label}
    {image && <a href={image} target="_blank" rel="noreferrer" aria-label={'Open full size ' + label.toLowerCase()}>
      <Maximize2 />
    </a>}
  </div>
}

function Markers({ scene, focused, focus }: Props) {
  return scene.frame?.anchors.map(({ x, y, label }, i) => <button
    className={`target${x < .18 ? ' on-left' : ''}${y < .28 ? ' at-top' : ''}`}
    key={i} aria-label={label} aria-pressed={focused === i}
    style={{left: 100 * x + '%', top: 100 * y + '%'}} onClick={() => focus(i)}>
    <span>{i + 1}</span>
  </button>)
}

export default function Pair(props: Props) {
  const { scene, failed, onFail } = props
  const { reference, onReady } = props
  const [viewFailed, loseView] = useState(false)
  const [overlay, compare] = useState(false)
  const [split, move] = useState(50)
  const ratio = reference ? Math.max(1.52, Math.min(2.5, reference.width / reference.height)) : 2.14
  const film = scene.frame || scene.still
  const place = scene.photo || scene.placeView
  const still = failed ? undefined : filmImage(scene)
  const view = viewFailed ? undefined : locationImage(scene)
  const wiping = !!(overlay && still && view)
  const placeLabel = !view ? 'Regional map' : scene.photo?.area ? 'Area photo' : 'Location photo'
  const style = { '--ratio': ratio, '--split': split + '%' } as CSSProperties
  const image = still && film && <FilmReference src={still} alt={film.alt} onReady={onReady} onFail={onFail} />
  return <section aria-label="Film and location comparison" className={wiping ? 'pair wiping' : 'pair'} style={style}>
    <figure className="pair-film" aria-busy={!!still && !reference}>
      <Label film label={film ? filmLabel(scene) : 'Film reference'} />
      <div className="pair-image">
        {still && film ? <>
          {scene.still?.linkedPreview
            ? <a href={film.source} target="_blank" rel="noreferrer" aria-label={film.credit}>{image}</a>
            : image}
          {!reference && <span className="loading" role="status">Loading film image…</span>}
          {reference && !wiping && <Markers {...props} />}
        </> : <div className="absent">
          <ImageOff /><strong>{failed ? 'The film image didn’t load.' : scene.withheld?.includes('film') ? 'Film image withheld.' : 'No film frame yet.'}</strong>
          {(film?.source || scene.shot) && <a href={film?.source || scene.shot} target="_blank" rel="noreferrer">See the source <ArrowUpRight /></a>}
        </div>}
      </div>
      <figcaption>
        {film && <a href={film.source} target="_blank" rel="noreferrer">{film.credit} <ArrowUpRight /></a>}
        {scene.frame && <> · <a href={scene.frame.license}>License</a> · {scene.frame.time || scene.frame.edition}</>}
        {scene.still?.kind === 'still' && <p>The source shows this scene. The exact frame in the released film is unconfirmed.</p>}
        {scene.still?.note && <p>{scene.still.note}</p>}
      </figcaption>
    </figure>
    {still && !scene.still?.linkedPreview && view && <button type="button" className="pair-toggle" aria-pressed={wiping}
      onClick={() => compare(!wiping)}>{wiping ? <><Columns2 /> Side by side</> : <><ArrowLeftRight /> Slide to compare</>}</button>}
    <figure className="pair-place">
      <Label label={placeLabel} image={view} />
      <div className="pair-image">
        {view && place ? <img className="in-person" src={view} alt={place.alt} onError={() => loseView(true)} /> : <Locator scene={scene} />}
      </div>
      <figcaption>
        {place && view ? <>
          <a href={place.source} target="_blank" rel="noreferrer">{place.credit} <ArrowUpRight /></a>
          {place.licenseUrl && <> · <a href={place.licenseUrl}>{place.license}</a></>}
          {scene.photo?.area && <p>{place.alt}</p>}
          {scene.placeView?.note && <p>{scene.placeView.note}</p>}
        </> : <>Natural Earth {viewFailed && place && <> · <a href={place.source}>Open location photo source <ArrowUpRight /></a></>}</>}
      </figcaption>
    </figure>
    {wiping && <div className="wipe-control">
      <span className="wipe-divider"><ArrowLeftRight /></span>
      <input type="range" value={split} onChange={e => move(Number(e.target.value))} min="0" max="100"
        aria-label="Reveal film image" aria-valuetext={`${split}% film image`} />
    </div>}
  </section>
}
