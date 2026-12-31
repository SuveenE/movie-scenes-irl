import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, MapPin, Search, Shuffle } from 'lucide-react'
import { useEffect } from 'react'
import { scenes } from '../catalog'
import type { Listing, Scene } from '../catalog'
import { cityLink, globeLink, region, route, sceneLink, sceneTotal, sequence } from './discovery'
import Globe from './Globe'
import { Ease } from './Ease'
import { Preview } from './Media'

export interface Selection<T = Listing> {
  scene: T
  saved: boolean
  toggle: () => void
}

export function BookmarkButton({ saved, toggle, scene, label }: Selection & { label?: string }) {
  return <button className="round save" aria-label={label ?? (saved ? 'Remove from saved' : 'Save scene')} aria-pressed={saved}
    title={saved ? 'Unsave ' + scene.film : 'Save ' + scene.film} onClick={toggle}>
    <Bookmark fill={saved ? 'currentColor' : 'none'} />
  </button>
}

function step(delta: number) {
  const { scene, view } = route(window.location.hash)
  if (view !== 'globe') return
  const position = sequence.indexOf(scene)
  window.location.hash = globeLink(sequence[(position + delta + sequence.length) % sequence.length])
}

export function Explore(props: Selection & { guide?: Scene; failed: boolean }) {
  const { scene, guide, failed } = props
  const position = sequence.indexOf(scene)
  const titleSize = scene.film.length > 43 ? 'long' : scene.film.length > 18 ? 'medium' : 'short'
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (document.querySelector('dialog[open]')) return
      if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.matches('input, textarea, select'))) return
      e.preventDefault()
      step(e.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return <main className="explore">
    <Globe scenes={scenes} selected={scene} choose={s => { window.location.hash = sceneLink(s) }} />
    <section className="peek" aria-label="Selected scene">
      <div className="peek-top">
        <a href={cityLink(scene)} className="city-link" aria-label={'Films shot in ' + region(scene)}><MapPin /> {region(scene)}</a>
        <a className="round find-city" href="#index" aria-label="Find a city" title="Find a city (/)"><Search /></a>
        <BookmarkButton {...props} />
      </div>
      {guide ? <Preview key={guide.id} scene={guide} /> :
        <div className="preview-pair loading-pair" role="status" aria-label={failed ? "Scene unavailable" : "Loading scene"}>
          <figure>
            <div className="mat">{failed && <button onClick={() => window.location.reload()}>Reload scene</button>}</div>
            <figcaption aria-hidden="true" />
          </figure>
          <figure><div className="mat" /></figure>
        </div>}
      <div aria-live="polite">
        <h1 key={scene.id} data-size={titleSize} title={scene.film}>{scene.film} <span className="year">{scene.year}</span></h1>
        <Ease scene={scene} />
        <p>{guide?.description}</p>
      </div>
      <div className="peek-end">
        <a className="action" href={sceneLink(scene)}>View scene <ArrowUpRight /></a>
        <div className="paging">
          <button className="round" title="Random scene" aria-label="Random scene" onClick={() => step(1 + Math.floor(Math.random() * (sequence.length - 1)))}><Shuffle /></button>
          <button className="round" aria-label="Previous scene" aria-keyshortcuts="ArrowLeft" onClick={() => step(-1)}><ArrowLeft /></button>
          <span>{String(position + 1).padStart(2, '0')} / {sceneTotal}</span>
          <button className="round" aria-label="Next scene" aria-keyshortcuts="ArrowRight" onClick={() => step(1)}><ArrowRight /></button>
        </div>
      </div>
    </section>
  </main>
}
