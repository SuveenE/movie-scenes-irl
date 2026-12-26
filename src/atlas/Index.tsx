import { ArrowUpRight, Bookmark, Search, X } from 'lucide-react'
import { search } from '../catalog'
import type { Scene } from '../catalog'
import { filmImage, locationImage } from './Media'
import { alphabetical, location, sceneLink } from './discovery'

type Props = {
  saved: Set<string>
  onlySaved: boolean
  query: string
  framesOnly: boolean
  change: (query: string, framesOnly?: boolean) => void
}

function Thumbnail({ scene, frame }: {scene: Scene; frame: boolean}) {
  const url = frame ? filmImage(scene) : locationImage(scene) || filmImage(scene)
  return <span className="thumb">
    {url && <img key={url} loading="lazy" alt="" src={url} onError={e => { e.currentTarget.hidden = true }} />}
  </span>
}

export function Index({ saved, onlySaved, query, framesOnly, change }: Props) {
  const base = onlySaved ? alphabetical.filter(s => saved.has(s.id)) : alphabetical
  const matches = search(base, query)
  const results = framesOnly ? matches.filter(s => s.frame || s.still?.kind === 'frame') : matches
  return <main className="directory">
    <h1>{onlySaved ? 'Saved scenes' : 'Scene index'} <span className="year">{results.length}</span></h1>
    {onlySaved && <p>Saved in this browser.</p>}
    {base.length > 0 && <>
      <div className="finder">
        <Search />
        <input id="search" type="text" autoFocus={!onlySaved} value={query} aria-label="Search films and places"
          placeholder="Search films, years or places" onChange={e => change(e.target.value)} />
        {query && <button className="round" aria-label="Clear search" onClick={() => { change(''); document.getElementById('search')?.focus() }}><X /></button>}
      </div>
      <div className="index-filters">
        {!onlySaved && <div className="suggest">Explore {['Sri Lanka', 'Singapore', 'Bangkok', 'Paris', 'Tokyo'].map(place =>
          <button key={place} onClick={() => change(place)} aria-pressed={query === place}>{place}</button>)}
        </div>}
        <label>
          <input type="checkbox" checked={framesOnly} onChange={e => change(query, e.target.checked)} />
          Film frames only
        </label>
      </div>
    </>}
    <ul className="results">
      {results.map(s => <li key={s.id}>
        <a href={sceneLink(s)}>
          <Thumbnail scene={s} frame={framesOnly} />
          <span><strong>{s.film}</strong> <small>{s.year}</small> {saved.has(s.id) && <Bookmark size={14} fill="currentColor" aria-label="Saved" />}</span>
          <span>{location(s)}</span>
          <ArrowUpRight />
        </a>
      </li>)}
    </ul>
    {!results.length && <div className="empty">
      {matches.length ? <><p>These scenes have stills without a confirmed frame.</p><button className="action" onClick={() => change(query, false)}>Include stills</button></> :
        base.length ? <><p>No scenes match “{query}”.</p><button className="action" onClick={() => change('')}>Clear search</button></> :
        <><p>Use the bookmark on a scene to keep it here.</p><a href="#index" className="action">Browse all scenes</a></>}
    </div>}
  </main>
}
