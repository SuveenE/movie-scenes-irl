import { useCallback, useState } from 'react'
import { ArrowUpRight, Camera, Check, CircleCheck, Copy, MapPin, PenLine, ChevronDown } from 'lucide-react'
import { cityLink, newScene, region } from '../atlas/discovery'
import { Ease } from '../atlas/Ease'
import { BookmarkButton } from '../atlas/Explore'
import type { Selection } from '../atlas/Explore'
import { filmLabel } from '../atlas/Media'
import Pair from './Pair'
import { MapActions, SceneMap } from './SceneMap'
import { framingSteps } from './framing'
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
  const label = state === 'copied' ? 'Copied' : 'Copy link'
  return state === 'manual' ?
    <input aria-label="Scene URL" readOnly autoFocus onFocus={e => e.target.select()} value={window.location.href} /> :
    <button className="round" title={label} aria-label={label} onClick={copy}>
      {state === 'copied' ? <Check /> : <Copy />}
    </button>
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

export function GuideTools(props: Selection) {
  return <div className="guide-tools"><CopyLink /><BookmarkButton {...props} /></div>
}

function Steps({ scene }: { scene: Scene }) {
  const [checked, setChecked] = useState<number[]>([])
  return <ol className="steps">
    {framingSteps(scene).map((step, i) => {
      const active = checked.includes(i)
      return <li key={i}>
        <button aria-pressed={active} onClick={() => setChecked(active ? checked.filter(n => n !== i) : [...checked, i])}>
          <span>{active ? <Check /> : i + 1}</span>{step}
        </button>
      </li>
    })}
  </ol>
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
  const [showNotes, setNotes] = useState(true)
  const [showMap, setMap] = useState(false)

  return <main className="guide">
    <div className="guide-heading">
      <div>
        <h1>{scene.film} <span className="year">{scene.year}</span></h1>
        <p className="address"><MapPin /><span>{scene.place} · <a className="city-link" href={cityLink(scene)} aria-label={'Films shot in ' + region(scene)}>{region(scene)}</a></span></p>
      </div>
      <MapActions scene={scene} open={showMap} onToggle={() => setMap(!showMap)} />
    </div>
    <div id="scene-map">{showMap && <SceneMap scene={scene} />}</div>
    <div className="shot-meta">
      <Ease scene={scene} />
      {(scene.framing || frame) && <button aria-pressed={showNotes} onClick={() => setNotes(!showNotes)}>
        <PenLine /> {showNotes ? 'Hide notes' : 'Show notes'}
      </button>}
    </div>
    <Pair scene={scene} focused={focused} focus={focus} showNotes={showNotes} failed={failed}
      onFail={onFail} reference={reference} onReady={setReference} />
    <section className="framing">
      <div>
        <h2>{recreation?.title ?? 'How to frame it'}</h2>
        {scene.caution && <p className="access-note">{scene.caution}</p>}
        <Steps scene={scene} />
        {frame && <div className="instructions">
          {frame.anchors.map((a, i) => <button key={i} aria-pressed={focused === i} onClick={() => { focus(i); setNotes(true) }}>
            <span>{i + 1}</span>
            <span><strong>{a.label}</strong>{a.instruction}</span>
          </button>)}
        </div>}
        {recreation && <div className="pose-sources">
          <a href={recreation.source} target="_blank" rel="noreferrer">Why fans visit <ArrowUpRight /></a>
          {recreation.rules && <a href={recreation.rules} target="_blank" rel="noreferrer">Venue rules <ArrowUpRight /></a>}
          <a href="#index?popular=1">Popular reshoots <ArrowUpRight /></a>
        </div>}
      </div>
      <div className="guide-actions">
        {cameraFrame && <>
          <button className="action" onClick={() => capture(true)}><Camera /> Match the shot</button>
          <p>Your photo stays on this device.</p>
        </>}
        <button className="recreated" aria-pressed={props.completed} onClick={props.toggleDone}>
          <CircleCheck /> {props.completed ? 'Recreated' : 'Mark as recreated'}
        </button>
      </div>
    </section>
    <details className="scene-notes">
      <summary>Scene notes &amp; credits <ChevronDown /></summary>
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
    </details>
    <Sources scene={scene} />
    {capturing && cameraFrame && <Capture
      frame={cameraFrame} label={filmLabel(scene)}
      film={scene.film} onClose={() => capture(false)}
    />}
  </main>
}
