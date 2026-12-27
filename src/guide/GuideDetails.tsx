import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { github } from '../atlas/discovery'
import type { Scene } from '../catalog'
import { guideSources } from './sources'
import './details.css'

export function AtlasCredits() {
  return <>
    <a href="https://metatake.net/">Metatake</a> · <a href="https://moviemaps.org/">MovieMaps</a> · <a href="https://movieloci.com/">Movieloci</a> · <a href={github + '/blob/main/ATTRIBUTION.md'}>All credits</a>
  </>
}

function Notes({ scene }: { scene: Scene }) {
  const { cue, recreation } = scene
  return <>
    <div>
      <h2>{scene.scene}</h2>
      <p>{scene.description}</p>
    </div>
    {scene.analysis && <div className="reading">
      <h2>{scene.still?.kind === 'still' ? 'Reading the still' : 'Reading the shot'}</h2>
      <p>{scene.analysis}</p>
    </div>}
    {(cue || recreation) && <div className="scene-references">
      {cue && <div className="cue">
        <a href={cue.source} target="_blank" rel="noreferrer" aria-label={'Timing source for ' + cue.time}>
          <strong>≈ {cue.time}{cue.time.length === 5 && ' (h:mm)'}</strong> <ArrowUpRight />
        </a>
        <p>{cue.note && cue.note + ' '}Timing may vary by cut.</p>
      </div>}
      {recreation && <div className="pose-sources">
        <a href={recreation.source} target="_blank" rel="noreferrer">Why fans visit <ArrowUpRight /></a>
        <a href="#index?popular=1">Popular reshoots</a>
      </div>}
    </div>}
  </>
}

function Credits({ scene }: { scene: Scene }) {
  const { credits } = scene
  return <>
    {credits && <div>
      <h2>Film credits</h2>
      <dl className="film-credits">
        <dt>Cinematography</dt><dd>{credits.cinematography.join(' · ')}</dd>
        <dt>Production</dt><dd>{credits.production.join(' · ')}</dd>
      </dl>
    </div>}
    <div>
      <h2>Scene sources</h2>
      <ul className="guide-sources">
        {guideSources(scene).map(({ href, publisher, purposes }) => <li key={href}>
          <a href={href} target="_blank" rel="noreferrer">
            <span>{publisher}</span>
            <span>{purposes.join(' · ')}</span>
            <ArrowUpRight />
          </a>
        </li>)}
      </ul>
    </div>
    <div className="atlas-credits">
      <h2>Site credits</h2>
      <AtlasCredits />
    </div>
  </>
}

const panels = [
  { id: 'scene-notes', label: 'Scene notes', Content: Notes },
  { id: 'scene-credits', label: 'Credits & sources', Content: Credits },
] as const

export function GuideDetails({ scene }: { scene: Scene }) {
  const [open, setOpen] = useState<typeof panels[number]['id']>()
  const details = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (open) details.current?.scrollIntoView({ block: 'nearest' })
  }, [open])

  return <div className="guide-details" ref={details} onKeyDown={event => {
    if (open && event.key === 'Escape') {
      document.getElementById(open + '-toggle')?.focus()
      setOpen(undefined)
    }
  }}>
    <div className="detail-toggles">
      {panels.map(({ id, label }) => <button key={id} id={id + '-toggle'}
        aria-expanded={open === id} aria-controls={id} onClick={() => setOpen(open === id ? undefined : id)}>
        {label} <ChevronDown />
      </button>)}
    </div>
    {panels.map(({ id, Content }) => <section key={id} id={id} hidden={open !== id} aria-labelledby={id + '-toggle'}>
      <Content scene={scene} />
    </section>)}
  </div>
}
