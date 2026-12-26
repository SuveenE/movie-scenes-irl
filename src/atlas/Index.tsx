import { ArrowUpRight, Bookmark, CircleCheck, Search, X } from 'lucide-react'
import { search } from '../catalog'
import type { Scene } from '../catalog'
import { locationImage } from './Media'
import { Ease } from './Ease'
import { alphabetical, isEasyShot, location, sceneLink, sequence } from './discovery'

type Props = {
  saved: Set<string>
  completed: Set<string>
  popular: boolean
  done: boolean
  onlySaved: boolean
  query: string
  framesOnly: boolean
  easyOnly: boolean
  change: (query: string, framesOnly?: boolean, easyOnly?: boolean) => void
}

function Thumbnail({ scene }: {scene: Scene}) {
  const url = locationImage(scene)
  return <span className="thumb">
    {url && <img key={url} loading="lazy" alt="" src={url} onError={e => { e.currentTarget.hidden = true }} />}
  </span>
}

export function Index({ saved, completed, onlySaved, done, popular, query, framesOnly, easyOnly, change }: Props) {
  const library = done ? completed : saved
  const base = onlySaved ? alphabetical.filter(s => library.has(s.id))
    : popular ? sequence.filter(s => s.recreation) : alphabetical
  const matches = search(base, query)
  const results = matches.filter(s =>
    (!framesOnly || s.frame || s.still?.kind === 'frame') && (!easyOnly || isEasyShot(s)))
  return <main className="directory">
    <h1>{onlySaved ? 'My scenes' : popular ? 'Popular reshoots' : 'Scene index'} <span className="year">{results.length}</span></h1>
    {onlySaved && <>
      <div className="library-tabs">
        <a href="#saved" aria-current={!done ? 'page' : undefined}><Bookmark /> Saved <strong>{saved.size}</strong></a>
        <a href="#saved?done=1" aria-current={done ? 'page' : undefined}><CircleCheck /> Recreated <strong>{completed.size}</strong></a>
      </div>
      <p className="library-note">Kept in this browser. Your photos stay on your device.</p>
    </>}
    {!onlySaved && <div className="collections">
      <a href="#index" aria-current={!popular ? 'page' : undefined}>All scenes</a>
      <a href="#index?popular=1" aria-current={popular ? 'page' : undefined}>Popular reshoots</a>
    </div>}
    {base.length > 0 && <>
      <div className="finder">
        <Search />
        <input id="search" type="text" autoFocus={!onlySaved && !popular} value={query} aria-label="Search films and places"
          placeholder="Search films, years or places" onChange={e => change(e.target.value)} />
        {query && <button className="round" aria-label="Clear search" onClick={() => { change(''); document.getElementById('search')?.focus() }}><X /></button>}
      </div>
      <div className="index-filters">
        {!onlySaved && !popular && <div className="suggest">Explore {['Sri Lanka', 'Singapore', 'Bangkok', 'Paris', 'Tokyo'].map(place =>
          <button key={place} onClick={() => change(place)} aria-pressed={query === place}>{place}</button>)}
        </div>}
        <label>
          <input type="checkbox" checked={easyOnly} onChange={e => change(query, framesOnly, e.target.checked)} />
          Easy shots
        </label>
        <label>
          <input type="checkbox" checked={framesOnly} onChange={e => change(query, e.target.checked)} />
          Film frames only
        </label>
      </div>
    </>}
    {popular && !easyOnly && <p className="library-note">Each guide links to a fan example or visitor story. A higher score means an easier shot.</p>}
    {easyOnly && results.length > 0 && <p>Rated 4 or 5 for ease. Check each guide for timing and access.</p>}
    <ul className={popular || onlySaved ? 'results scene-cards' : 'results'}>
      {results.map(s => <li key={s.id}>
        <a href={sceneLink(s)}>
          <Thumbnail scene={s} />
          <span><strong>{s.film}</strong> <small>{s.year}</small> {saved.has(s.id) && <Bookmark size={14} fill="currentColor" aria-label="Saved" />}
            {completed.has(s.id) && <CircleCheck size={16} aria-label="Recreated" />}
            {popular && <span className="pose-title">{s.recreation?.title}</span>}
          </span>
          <span>{location(s)}<Ease scene={s} compact /></span>
          <ArrowUpRight />
        </a>
      </li>)}
    </ul>
    {!results.length && <div className="empty">
      {matches.length ? <><p>{easyOnly ? 'No easy shots match these filters.' : 'No confirmed frames for these scenes.'}</p><button className="action" onClick={() => change(query, false, false)}>Show all scenes</button></> :
        base.length ? <><p>No scenes match “{query}”.</p><button className="action" onClick={() => change('')}>Clear search</button></> :
        done ? <><p>Choose “Mark as recreated” on a guide after you take the shot.</p><a className="action" href="#index?popular=1">Find a pose</a></> :
        <><p>Use the bookmark on a scene to keep it here.</p><a href="#index" className="action">Browse all scenes</a></>}
    </div>}
  </main>
}
