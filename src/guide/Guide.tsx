import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, Camera, Check, Copy, MapPin, Maximize2, Scan } from 'lucide-react'
import { globeLink, newScene, region } from '../atlas/discovery'
import { BookmarkButton } from '../atlas/Explore'
import type { Selection } from '../atlas/Explore'
import { Credit, Media, coordinates, mediaLabel } from '../atlas/Media'
import Capture from '../capture/Capture'
import type { Scene } from '../catalog'
import './guide.css'

function CopyLink() {
  const [state, change] = useState<'ready' | 'copied' | 'manual'>('ready')
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      change('copied')
    } catch { change('manual') }
  }
  return state === 'manual' ?
    <input aria-label="Scene URL" readOnly autoFocus onFocus={e => e.target.select()} value={window.location.href} /> :
    <button onClick={copy}>{state === 'copied' ? <><Check /> Copied</> : <><Copy /> Copy link</>}</button>
}

function Reference({ scene, focused, focus }: { scene: Scene; focused: number; focus: (i: number) => void }) {
  const { frame, photo } = scene
  const image = frame ? '/frames/' + frame.file : photo ? '/places/' + photo.file : null
  return <figure>
    <div className="print">
      <Media scene={scene} />
      {frame?.anchors.map(({x, y, label}, i) => <button
        className={`target${x < .18 ? ' on-left' : ''}${y < .28 ? ' at-top' : ''}`} key={i} aria-label={label} aria-pressed={focused === i}
        style={{left: 100 * x + '%', top: 100 * y + '%'}} onClick={() => focus(i)}>
        <span>{i + 1}</span>
      </button>)}
    </div>
    <figcaption>
      <div className="metadata">
        <span>{mediaLabel(scene)} {frame?.time}</span>
        {image && <a href={image} target="_blank" rel="noreferrer"><Maximize2 /> Full size</a>}
      </div>
      <p>{frame?.edition || photo?.alt}</p>
      <Credit scene={scene} />
      {scene.shot && <a className="still-link" href={scene.shot} target="_blank" rel="noreferrer">See this location in the film <ArrowUpRight /></a>}
    </figcaption>
  </figure>
}

function Sources({ scene }: {scene: Scene}) {
  return <div className="sources">
    {scene.reference && scene.reference !== scene.shot &&
      <a href={scene.reference} target="_blank" rel="noreferrer">Further reading <ArrowUpRight /></a>}
    <a href={scene.source} target="_blank" rel="noreferrer">Location source <ArrowUpRight /></a>
    {scene.metatake && <a href="https://zenodo.org/records/21336968" target="_blank" rel="noreferrer">Source dataset <ArrowUpRight /></a>}
    {scene.imdb && <a href={`https://www.imdb.com/title/${scene.imdb}/mediaindex/`} target="_blank" rel="noreferrer">IMDb gallery <ArrowUpRight /></a>}
    <a href={newScene + '&title=' + encodeURIComponent('Correction for ' + scene.film)}>Suggest a correction <ArrowUpRight /></a>
  </div>
}

export function Guide(props: Selection) {
  const { scene } = props
  const { frame, photo } = scene
  const [focused, focus] = useState(0)
  const [capturing, capture] = useState(false)
  const allowCamera = !scene.filesOnly
  const usePhoto = !frame && photo && !photo.area
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${scene.lat},${scene.lon}`

  return <main className="guide">
    <div className="guide-nav">
      <a href={globeLink(scene)}><ArrowLeft /> Show on globe</a>
      <CopyLink />
      <BookmarkButton {...props} />
    </div>
    <h1>{scene.film} <span className="year">{scene.year}</span></h1>
    <p className="address"><MapPin /> {scene.place} · {region(scene)}</p>
    <div className="spread">
      <Reference scene={scene} focused={focused} focus={focus} />
      <section className="direction">
        <h2>{scene.scene}</h2>
        <p>{scene.description}</p>
        {scene.cue && <a className="cue" href={scene.cue.source} target="_blank" rel="noreferrer">
          <strong>≈ {scene.cue.time}{scene.cue.time.length === 5 ? ' (h:mm)' : ''}</strong>
          <span>{scene.cue.note} Timing may vary by cut.</span><ArrowUpRight />
        </a>}
        <h3>How to frame it</h3>
        <p>{scene.hint ?? 'Choose a frame from the film. Start with a fixed point in the background and line up the horizon before placing your subject.'}</p>
        {frame && <div className="instructions">
          {frame.anchors.map((a, i) => <button key={i} aria-pressed={focused === i} onClick={() => focus(i)}>
            <span>{i + 1}</span>
            <span><strong>{a.label}</strong>{a.instruction}</span>
          </button>)}
        </div>}
        <button className="action" onClick={() => capture(true)}>
          {allowCamera ? <Camera /> : <Scan />} {allowCamera ? 'Match the shot' : 'Compare photos'}
        </button>
        <p className="privacy">{frame ? 'Use this frame or choose your own.' : usePhoto ? 'Start with the location photo or choose a film frame.' : 'Bring a film frame you have permission to use.'} Your photos stay on this device.</p>
      </section>
    </div>
    <section className="directions">
      <div>
        <h3>Finding the spot</h3>
        <p>Use the pin as a starting point. The exact camera position is unverified.</p>
        {scene.caution && <p>{scene.caution}</p>}
      </div>
      <div>
        <span>{coordinates(scene)}</span>
        <a href={mapLink} target="_blank" rel="noreferrer">Open in Google Maps <ArrowUpRight /></a>
      </div>
    </section>
    <Sources scene={scene} />
    {capturing && <Capture
      frame={frame ? '/frames/' + frame.file : undefined}
      locationPhoto={usePhoto ? '/places/' + photo.file : undefined}
      film={scene.film} allowCamera={allowCamera} onClose={() => capture(false)}
    />}
  </main>
}
