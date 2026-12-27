import { useCallback, useState } from 'react'
import { ArrowUpRight, Camera, Clapperboard, ImageOff, Clock3 } from 'lucide-react'
import type { Scene } from '../catalog'
import { angleLabels } from '../atlas/discovery'
import { filmImage, filmLabel, locationImage, LocationPhoto, Locator } from '../atlas/Media'
import ReferenceImage from './ReferenceImage'
import GuideImage, { aspect, type Picture } from './GuideImage'
import { panelLayout } from './framing'
import './pair.css'

type Props = {
  scene: Scene
  reference?: HTMLCanvasElement
  onReady: (canvas: HTMLCanvasElement) => void
  failed: boolean
  onFail: () => void
}

export default function Pair({ scene, failed, onFail, reference, onReady }: Props) {
  const [viewFailed, loseView] = useState(false)
  const onViewFail = useCallback(() => loseView(true), [])
  const [photo, setPhoto] = useState<Picture>()
  const [filmRatio, placeRatio] = panelLayout(reference ? aspect(reference) : 1.65, photo ? aspect(photo) : 1.65)
  const other = scene.still?.otherPanel
  const filmLink = scene.sourceOnly?.film
  const photoLink = scene.sourceOnly?.location
  const time = scene.cue?.time ?? scene.frame?.time
  const film = scene.frame || scene.still
  const place = scene.photo || scene.placeView
  const still = failed ? undefined : filmImage(scene)
  const view = viewFailed ? undefined : locationImage(scene)
  const placeLabel = !view ? 'Regional map' : scene.photo?.area ? 'Area photo' : 'Location photo'
  const label = film ? filmLabel(scene) : 'Film reference'
  const image = still && film && <ReferenceImage src={still} alt={film.alt} half={!!scene.placeView?.screenPosition} screenRatio={scene.still?.screenRatio}
    screenPosition={scene.still?.screenPosition} onReady={onReady} onFail={onFail} />
  return <section aria-label="Film and location" className="pair" style={{ gridTemplateColumns: `minmax(0, ${filmRatio}fr) minmax(0, ${placeRatio}fr)` }}>
    <figure className="pair-film" aria-busy={!!still && !reference}>
      <div className="pair-heading">
        <span className="pair-label"><Clapperboard /> {label}</span>
        {time && <span title="Timing may vary by cut"><Clock3 /> {time}{time.length === 5 && ' (h:mm)'}</span>}
      </div>
      <GuideImage label={label} image={reference} ratio={filmRatio} linked={scene.still?.linkedPreview}>
        {filmLink ? <div className="absent">
          <Clapperboard />
          <a href={filmLink.source} target="_blank" rel="noreferrer">View at source <ArrowUpRight /></a>
        </div> : still && film ? <>
          {scene.still?.linkedPreview
            ? <a href={film.source} target="_blank" rel="noreferrer" aria-label={film.credit}>{image}</a>
            : image}
          {!reference && <span className="loading" role="status">Loading film image…</span>}
        </> : <div className="absent">
          <ImageOff /><strong>{failed ? 'The film image didn’t load.' : scene.withheld?.includes('film') ? 'Film image withheld.' : 'No film frame yet.'}</strong>
          {(film?.source || scene.shot) && <a href={film?.source || scene.shot} target="_blank" rel="noreferrer">See the source <ArrowUpRight /></a>}
        </div>}
      </GuideImage>
      <figcaption>
        {filmLink?.credit}
        {film && <a href={film.source} target="_blank" rel="noreferrer">{film.credit} <ArrowUpRight /></a>}
        {scene.frame && <>
          {' · '}<a href={scene.frame.license}>License</a>
          {!scene.frame.time && ' · ' + scene.frame.edition}
        </>}
        {scene.still?.kind === 'still' && <p>The source shows this scene. The exact frame in the released film is unconfirmed.</p>}
        {scene.still?.note && <p>{scene.still.note}</p>}
        {typeof other === 'object' && <p>
          The original comparison also credits <a href={other.source} target="_blank" rel="noreferrer">{other.credit}</a>
          {' · '}<a href={other.licenseUrl}>{other.license}</a>
        </p>}
        {scene.recreation?.clip && <p>
          <a href={scene.recreation.clip} target="_blank" rel="noreferrer">
            Watch the pose at {scene.recreation.offset} in the clip <ArrowUpRight />
          </a>
        </p>}
      </figcaption>
    </figure>
    <figure className="pair-place">
      <div className="pair-heading pair-label">
        <span><Camera /> {placeLabel}</span>
        {view && still && scene.angle && <span>{angleLabels[scene.angle]}</span>}
      </div>
      <GuideImage label={placeLabel} image={photo} ratio={placeRatio}>
        {view && place ? <LocationPhoto scene={scene} className="in-person" src={view} alt={place.alt} onFail={onViewFail} onReady={setPhoto} /> : <Locator scene={scene} />}
      </GuideImage>
      <figcaption>
        {place && view ? <>
          <a href={place.source} target="_blank" rel="noreferrer">{place.credit} <ArrowUpRight /></a>
          {view && !scene.placeView?.screenPosition && <> · <a href={view} target="_blank" rel="noreferrer">Full&nbsp;size</a></>}
          {place.licenseUrl && <> · <a href={place.licenseUrl}>{place.license}</a></>}
          {scene.photo?.area && <p>{place.alt}</p>}
          {place.note && <p>{place.note}</p>}
        </> : photoLink ? <>
          <a href={photoLink.source} target="_blank" rel="noreferrer">View photo source <ArrowUpRight /></a>
          <p>{photoLink.credit} · Map by Natural Earth</p>
        </> : <>Natural Earth {viewFailed && place && <> · <a href={place.source}>Open location photo source <ArrowUpRight /></a></>}</>}
      </figcaption>
    </figure>
  </section>
}
