import { ArrowUpRight, Bookmark, Search, X } from 'lucide-react'
import { search } from '../catalog'
import { alphabetical, location, sceneLink } from './discovery'

type Props = {
  saved: Set<string>
  onlySaved: boolean
  query: string
  change: (query: string) => void
}

export function Index({ saved, onlySaved, query, change }: Props) {
  const base = onlySaved ? alphabetical.filter(s => saved.has(s.id)) : alphabetical
  const results = search(base, query)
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
      {!onlySaved && <div className="suggest">Explore {['Sri Lanka', 'Singapore', 'Bangkok', 'Paris', 'Tokyo'].map(place =>
        <button key={place} onClick={() => change(place)} aria-pressed={query === place}>{place}</button>)}</div>}
    </>}
    <ul className="results">
      {results.map(s => <li key={s.id}>
        <a href={sceneLink(s)}>
          <span className="thumb">{(s.frame || s.photo) && <img loading="lazy" alt="" src={s.frame ? '/frames/' + s.frame.file : '/places/' + s.photo?.file} />}</span>
          <span><strong>{s.film}</strong> <small>{s.year}</small> {saved.has(s.id) && <Bookmark size={14} fill="currentColor" aria-label="Saved" />}</span>
          <span>{location(s)}</span>
          <ArrowUpRight />
        </a>
      </li>)}
    </ul>
    {!results.length && <div className="empty">
      {base.length ? <><p>No scenes match “{query}”.</p><button className="action" onClick={() => change('')}>Clear search</button></> :
        <><p>Use the bookmark on a scene to keep it here.</p><a href="#index" className="action">Browse all scenes</a></>}
    </div>}
  </main>
}
