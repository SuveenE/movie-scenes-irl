import { useCallback, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Camera, Check, CircleCheck, Copy, MapPin } from 'lucide-react'
import { globeLink, newScene, region } from '../atlas/discovery'
import { Ease } from '../atlas/Ease'
import { BookmarkButton } from '../atlas/Explore'
import type { Selection } from '../atlas/Explore'
import { coordinates, filmLabel } from '../atlas/Media'
import Pair from './Pair'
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

function FilmCredits({ credits }: {credits: NonNullable<Scene['credits']>}) {
  return <dl className="film-credits">
    <dt>Cinematography</dt><dd>{credits.cinematography.join(', ')}</dd>
    <dt>Production</dt><dd>{credits.production.join(', ')}</dd>
    <dt>Credit sources</dt>
    <dd>{credits.sources.map(source =>
      <a key={source} href={source} target="_blank" rel="noreferrer">
        {new URL(source).hostname.replace(/^www\./, '')} <ArrowUpRight />
      </a>
    )}</dd>
  </dl>
}

function Sources({ scene }: {scene: Scene}) {
  return <div className="sources">
    {scene.shot && scene.shot !== scene.still?.source && <a href={scene.shot} target="_blank" rel="noreferrer">Scene comparison <ArrowUpRight /></a>}
    {scene.reference && scene.reference !== scene.shot &&
      <a href={scene.reference} target="_blank" rel="noreferrer">Further reading <ArrowUpRight /></a>}
    <a href={scene.source} target="_blank" rel="noreferrer">Location source <ArrowUpRight /></a>
    {scene.metatake && <a href="https://zenodo.org/records/21336968" target="_blank" rel="noreferrer">Source dataset <ArrowUpRight /></a>}
    {scene.imdb && <a href={`https://www.imdb.com/title/${scene.imdb}/mediaindex/`} target="_blank" rel="noreferrer">IMDb gallery <ArrowUpRight /></a>}
    <a href={'#copyright/' + scene.id}>Report a rights concern</a>
    <a href={newScene + '&title=' + encodeURIComponent('Correction for ' + scene.film)}>Suggest a correction <ArrowUpRight /></a>
  </div>
}

export function Guide(props: Selection & { completed: boolean; toggleDone: () => void }) {
  const { scene } = props
  const { frame, recreation } = scene
  const [failed, fail] = useState(false)
  const [reference, setReference] = useState<HTMLCanvasElement>()
  const onFail = useCallback(() => fail(true), [])
  const [focused, focus] = useState(0)
  const [capturing, capture] = useState(false)
  const cameraFrame = !scene.filesOnly && !scene.still?.linkedPreview && !failed ? reference : undefined
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${scene.lat},${scene.lon}`

  return <main className="guide">
    <div className="guide-nav">
      <a href={globeLink(scene)}><ArrowLeft /> Show on globe</a>
      <CopyLink />
      <BookmarkButton {...props} />
    </div>
    <div className="guide-heading">
      <div>
        <h1>{scene.film} <span className="year">{scene.year}</span></h1>
        <p className="address"><MapPin /> {scene.place} · {region(scene)}</p>
      </div>
      <div className="guide-actions">
        <a className="action" href={mapLink} target="_blank" rel="noreferrer">Open in Google Maps <ArrowUpRight /></a>
        <button aria-pressed={props.completed} onClick={props.toggleDone}>
          <CircleCheck /> {props.completed ? 'Recreated' : 'Mark as recreated'}
        </button>
      </div>
    </div>
    <div className="shot-meta">
      <Ease scene={scene} />
      {recreation?.clip
        ? <a href={recreation.clip} target="_blank" rel="noreferrer">Watch the pose at {recreation.offset} in the clip <ArrowUpRight /></a>
        : recreation && <a href="#index?popular=1">Popular reshoots <ArrowUpRight /></a>}
    </div>
    <Pair scene={scene} focused={focused} focus={focus} failed={failed} onFail={onFail} reference={reference} onReady={setReference} />
    <div className="spread">
      <section className="direction">
        <h2>{scene.scene}</h2>
        <p>{scene.description}</p>
        {scene.analysis && <div className="reading">
          <h3>{scene.still?.kind === 'still' ? 'Reading the still' : 'Reading the shot'}</h3>
          <p>{scene.analysis}</p>
        </div>}
        {scene.cue && <a className="cue" href={scene.cue.source} target="_blank" rel="noreferrer">
          <strong>≈ {scene.cue.time}{scene.cue.time.length === 5 ? ' (h:mm)' : ''}</strong>
          <span>{scene.cue.note} Timing may vary by cut.</span><ArrowUpRight />
        </a>}
        {scene.credits && <FilmCredits credits={scene.credits} />}
      </section>
      <section className="direction pose">
        <h3>{recreation?.title ?? 'How to frame it'}</h3>
        <p>{scene.hint ?? 'Choose a frame from the film. Start with a fixed point in the background and line up the horizon before placing your subject.'}</p>
        {recreation && <div className="pose-sources">
          <a href={recreation.source} target="_blank" rel="noreferrer">Why fans visit <ArrowUpRight /></a>
          {recreation.rules && <a href={recreation.rules} target="_blank" rel="noreferrer">Venue rules <ArrowUpRight /></a>}
        </div>}
        {scene.caution && <p className="access-note">{scene.caution}</p>}
        {frame && <div className="instructions">
          {frame.anchors.map((a, i) => <button key={i} aria-pressed={focused === i} onClick={() => focus(i)}>
            <span>{i + 1}</span>
            <span><strong>{a.label}</strong>{a.instruction}</span>
          </button>)}
        </div>}
        {cameraFrame && <>
          <button className="action" onClick={() => capture(true)}><Camera /> Match the shot</button>
          <p className="privacy">Line up the frame with your camera. Your photo stays on this device.</p>
        </>}
      </section>
    </div>
    <section className="directions">
      <div>
        <h3>Finding the spot</h3>
        <p>Use the pin as a starting point. The exact camera position is unverified.</p>
      </div>
      <div>
        <span>{coordinates(scene)}</span>
      </div>
    </section>
    <Sources scene={scene} />
    {capturing && cameraFrame && <Capture
      frame={cameraFrame} label={filmLabel(scene)}
      film={scene.film} onClose={() => capture(false)}
    />}
  </main>
}
