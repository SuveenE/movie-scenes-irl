import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, MapPin, Shuffle } from 'lucide-react'
import { scenes } from '../catalog'
import type { Scene } from '../catalog'
import { globeLink, region, sceneLink, sequence } from './discovery'
import Globe from './Globe'
import { Credit, Media, mediaLabel } from './Media'

export interface Selection {
  scene: Scene
  saved: boolean
  toggle: () => void
}

export function BookmarkButton({ saved, toggle, scene }: Selection) {
  return <button className="round save" aria-label={saved ? 'Remove from saved' : 'Save scene'} aria-pressed={saved}
    title={saved ? 'Unsave ' + scene.film : 'Save ' + scene.film} onClick={toggle}>
    <Bookmark fill={saved ? 'currentColor' : 'none'} />
  </button>
}

export function Explore(props: Selection) {
  const { scene } = props
  const position = sequence.indexOf(scene)
  const step = (delta: number) => {
    window.location.hash = globeLink(sequence[(position + delta + sequence.length) % sequence.length])
  }
  return <main className="explore">
    <Globe scenes={scenes} selected={scene} choose={s => { window.location.hash = sceneLink(s) }} />
    <section className="peek" aria-label="Selected scene">
      <div className="peek-top">
        <span><MapPin /> {region(scene)}</span>
        <BookmarkButton {...props} />
      </div>
      <a className="mat" href={sceneLink(scene)} aria-label={'Explore ' + scene.film}>
        <Media scene={scene} />
      </a>
      <div className="metadata"><span>{mediaLabel(scene)} {scene.frame?.time}</span><Credit scene={scene} /></div>
      <div aria-live="polite">
        <h1>{scene.film} <span className="year">{scene.year}</span></h1>
        <p>{scene.description}</p>
      </div>
      <div className="peek-end">
        <a className="action" href={sceneLink(scene)}>View scene <ArrowUpRight /></a>
        <div className="paging">
          <button className="round" title="Random scene" aria-label="Random scene" onClick={() => step(1 + Math.floor(Math.random() * (sequence.length - 1)))}><Shuffle /></button>
          <button className="round" aria-label="Previous scene" onClick={() => step(-1)}><ArrowLeft /></button>
          <span>{String(position + 1).padStart(2, '0')} / {sequence.length}</span>
          <button className="round" aria-label="Next scene" onClick={() => step(1)}><ArrowRight /></button>
        </div>
      </div>
    </section>
  </main>
}
