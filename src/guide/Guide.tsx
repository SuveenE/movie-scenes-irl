import { useCallback, useState } from 'react'
import { ArrowUpRight, Camera, Check, CircleCheck, Copy, MapPin } from 'lucide-react'
import { cityLink, region } from '../atlas/discovery'
import { Ease } from '../atlas/Ease'
import { BookmarkButton } from '../atlas/Explore'
import type { Selection } from '../atlas/Explore'
import { filmLabel } from '../atlas/Media'
import Pair from './Pair'
import { GuideDetails } from './GuideDetails'
import { CopyCoordinates, MapActions, SceneMap } from './SceneMap'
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

export function GuideTools(props: Selection) {
  return <div className="guide-tools"><CopyLink /><BookmarkButton {...props} /></div>
}

function Steps({ scene }: { scene: Scene }) {
  const [checked, setChecked] = useState<number[]>([])
  const steps = framingSteps(scene)
  for (const { label, instruction } of scene.frame?.anchors ?? []) steps.push(`${label}. ${instruction}`)
  return <ol className="steps">
    {steps.map((step, i) => {
      const active = checked.includes(i)
      return <li key={i}>
        <button aria-pressed={active} aria-label={`Step ${i + 1}. ${step}`}
          onClick={() => setChecked(active ? checked.filter(n => n !== i) : [...checked, i])}>
          <span>{active ? <Check /> : i + 1}</span>{step}
        </button>
      </li>
    })}
  </ol>
}

export function Guide(props: Selection<Scene> & { completed: boolean; toggleDone: () => void }) {
  const { scene } = props
  const { recreation } = scene
  const [failed, fail] = useState(false)
  const [reference, setReference] = useState<HTMLCanvasElement>()
  const onFail = useCallback(() => fail(true), [])
  const [capturing, capture] = useState(false)
  const cameraFrame = !scene.filesOnly && !scene.still?.linkedPreview && !failed ? reference : undefined
  const [showMap, setMap] = useState(false)

  return <main className="guide">
    <div className="guide-heading">
      <div>
        <h1>{scene.film} <span className="year">{scene.year}</span></h1>
        <p className="address">
          <MapPin />
          <span>
            <span className="address-place">{scene.place} · </span>
            <a className="city-link" href={cityLink(scene)} aria-label={'Films shot in ' + region(scene)}>{region(scene)}</a>
          </span>
        </p>
      </div>
      <MapActions scene={scene} open={showMap} onToggle={() => setMap(!showMap)} />
    </div>
    <div className="shot-meta">
      <Ease scene={scene} />
      <CopyCoordinates scene={scene} />
    </div>
    <div id="scene-map">{showMap && <SceneMap scene={scene} />}</div>
    <Pair scene={scene} failed={failed} onFail={onFail} reference={reference} onReady={setReference} />
    <section className="framing">
      <div>
        <h2>{recreation?.title ?? 'How to frame it'}</h2>
        {(scene.caution || recreation?.rules) && <p className="access-note">
          {scene.caution}{' '}
          {recreation?.rules && <a href={recreation.rules} target="_blank" rel="noreferrer">Venue rules <ArrowUpRight /></a>}
        </p>}
        <Steps scene={scene} />
      </div>
      <div className="guide-actions">
        {cameraFrame && <button className="action" onClick={() => capture(true)} aria-describedby="photo-privacy">
          <Camera /> Match the shot
        </button>}
        <button className="recreated" aria-pressed={props.completed} onClick={props.toggleDone}>
          <CircleCheck /> {props.completed ? 'Recreated' : 'Mark as recreated'}
        </button>
        {cameraFrame && <p id="photo-privacy">Your photo stays on this device.</p>}
      </div>
    </section>
    <GuideDetails scene={scene} />
    {capturing && cameraFrame && <Capture
      frame={cameraFrame} label={filmLabel(scene)}
      film={scene.film} onClose={() => capture(false)}
    />}
  </main>
}
