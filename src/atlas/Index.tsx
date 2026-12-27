import { memo, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Bookmark, CircleCheck } from 'lucide-react'
import { destination, normalize, search, seriesName } from '../catalog'
import type { Listing } from '../catalog'
import { chartDate, chartSource, imdbRank } from '../catalog/chart'
import { warmGuide } from '../catalog/useGuide'
import { filterScenes } from '../catalog/filters'
import { Collections, Finder, missingLink } from './ExploreControls'
import { FilterBar } from './FilterBar'
import { Locator } from './Media'
import { Ease } from './Ease'
import { BookmarkButton } from './Explore'
import { alphabetical, cityFilms, filterParams, location, sceneLink, sceneTotal, sequence, type Filters } from './discovery'

type Props = {
  saved: Set<string>
  toggleSaved: (id: string) => void
  completed: Set<string>
  popular: boolean
  done: boolean
  onlySaved: boolean
  filters: Filters
  change: (patch: Partial<Filters>) => void
}

function MapThumbnail({ scene }: {scene: Listing}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [visible, show] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (visible) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) show(true)
    }, { rootMargin: '320px 0px' })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [visible])
  return <span ref={ref} className="thumb">{visible && <Locator scene={scene} compact />}</span>
}

function Thumbnail({ scene }: {scene: Listing}) {
  const url = scene.thumbnail
  if (!url) return <MapThumbnail scene={scene} />
  return <span className="thumb">
    <img key={url} loading="lazy" alt="" src={url} onError={e => { e.currentTarget.hidden = true }} />
  </span>
}

function FilmTitle({ scene, ranked }: { scene: Listing; ranked: boolean }) {
  const series = seriesName(scene)
  return <>
    {ranked && <span className="chart-rank">IMDb #{imdbRank(scene.imdb)}</span>}
    <strong>{scene.film}</strong> <small>{scene.year}{series && !scene.film.includes(series) && ' · ' + series}</small>
  </>
}

type ResultsProps = Pick<Props, 'saved' | 'toggleSaved' | 'completed' | 'popular' | 'onlySaved'> & {
  ranked: boolean
  films?: Listing[][]
  results: Listing[]
}

const SceneRow = memo(function SceneRow({ scene, ranked, saved, completed, popular, position, total }: {
  scene: Listing; ranked: boolean; saved: boolean; completed: boolean; popular: boolean; position: number; total: number
}) {
  return <li aria-posinset={position} aria-setsize={total}>
    <a href={sceneLink(scene)} onFocus={() => warmGuide(scene)} onPointerEnter={e => { if (e.pointerType === 'mouse') warmGuide(scene) }}>
      <Thumbnail scene={scene} />
      <span><FilmTitle scene={scene} ranked={ranked} /> {saved && <Bookmark size={14} fill="currentColor" aria-label="Saved" />}
        {completed && <CircleCheck size={16} aria-label="Recreated" />}
        {popular && <span className="pose-title">{scene.recreation?.title}</span>}
      </span>
      <span>{location(scene)}<Ease scene={scene} compact /></span>
      <ArrowUpRight />
    </a>
  </li>
})

const pageSize = 32

function Results({ films, results, ranked, saved, toggleSaved, completed, popular, onlySaved }: ResultsProps) {
  const [limit, setLimit] = useState(pageSize)
  const more = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const total = films?.length ?? results.length

  useEffect(() => {
    const button = more.current
    if (!button || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && document.activeElement !== button) setLimit(limit + pageSize)
    }, { rootMargin: '640px 0px' })
    observer.observe(button)
    return () => observer.disconnect()
  }, [limit, total])

  function loadMore() {
    setLimit(limit + pageSize)
    requestAnimationFrame(() => list.current?.children[limit]?.querySelector('a')?.focus())
  }

  function stop(s: Listing, lead = false) {
    return <div className="city-stop" key={s.id}>
      <a href={sceneLink(s)} onFocus={() => warmGuide(s)} onPointerEnter={e => { if (e.pointerType === 'mouse') warmGuide(s) }} aria-label={s.film + ' at ' + s.place}>
        <Thumbnail scene={s} />
        <span>{lead ? <FilmTitle scene={s} ranked={ranked} /> : <small>{s.scene}</small>}
          {completed.has(s.id) && <CircleCheck size={16} aria-label="Recreated" />}
        </span>
        <span>{s.place}<Ease scene={s} compact /></span>
      </a>
      <BookmarkButton scene={s} saved={saved.has(s.id)} toggle={() => toggleSaved(s.id)}
        label={(saved.has(s.id) ? 'Unsave ' : 'Save ') + s.film + ' at ' + s.place} />
    </div>
  }
  return <>
    {films ? <ul ref={list} className="city-results">
      {films.slice(0, limit).map(([first, ...others], index) => <li key={first.id} aria-posinset={index + 1} aria-setsize={total}>
        {stop(first, true)}
        {others.length > 0 && <details>
          <summary>{others.length} more {others.length === 1 ? 'location' : 'locations'}</summary>
          {others.map(s => stop(s))}
        </details>}
      </li>)}
    </ul> :
    <ul ref={list} className={popular || onlySaved ? 'results scene-cards' : 'results'}>
      {results.slice(0, limit).map((s, index) => <SceneRow key={s.id} scene={s} ranked={ranked}
        saved={saved.has(s.id)} completed={completed.has(s.id)} popular={popular} position={index + 1} total={total} />)}
    </ul>}
    {limit < total && <button ref={more} className="action" onClick={loadMore}>Show more results</button>}
  </>
}

export function Index({ saved, toggleSaved, completed, onlySaved, done, popular, filters, change }: Props) {
  const { query, ease, imdb } = filters
  const ranked = !!imdb
  const remaining = filterParams(filters).toString()
  const clearFilters = () => change({ ease: [], decade: [], angle: [], imdb: undefined, sort: undefined, framesOnly: false })
  const library = done ? completed : saved
  const base = onlySaved ? alphabetical.filter(s => library.has(s.id))
    : popular ? sequence.filter(s => s.recreation) : alphabetical
  const matches = search(base, query)
  const results = filterScenes(matches, filters, imdbRank)
  const city = onlySaved || popular ? undefined : destination(query)
  const films = city && cityFilms(results, !!filters.sort)
  if (!filters.sort && ranked && films) films.sort(([a], [b]) => imdbRank(a.imdb)! - imdbRank(b.imdb)!)
  const chartCount = ranked ? new Set(results.map(s => s.imdb)).size : 0
  const cityName = city && normalize(city.city)
  const title = cityName && !city.term && alphabetical.find(s => normalize(s.film) === cityName && !matches.includes(s))
  const savedHere = city && matches.filter(s => saved.has(s.id)).length
  return <main className="directory">
    {city && films ? <div className="city-heading">
      <h1 className="destination">{city.city} <span className="year">
        {films.length} {films.length === 1 ? 'film' : 'films'} · {results.length} {results.length === 1 ? 'scene' : 'scenes'}
      </span></h1>
      {!!savedHere && <a className="saved-here" href={'#saved?' + new URLSearchParams({ q: query })}>Saved here ({savedHere})</a>}
    </div> :
      <h1>{onlySaved ? 'My scenes' : popular ? 'Popular reshoots' : 'Explore'} <span className="year">{!onlySaved && !popular && results.length === alphabetical.length ? sceneTotal : results.length}</span></h1>}
    {onlySaved && <>
      <div className="library-tabs">
        <a href={remaining ? `#saved?${remaining}` : "#saved"} aria-current={!done ? 'page' : undefined}><Bookmark /> Saved <strong>{saved.size}</strong></a>
        <a href={remaining ? `#saved?done=1&${remaining}` : "#saved?done=1"} aria-current={done ? 'page' : undefined}><CircleCheck /> Recreated <strong>{completed.size}</strong></a>
      </div>
      <p className="library-note">Kept in this browser. Your photos stay on your device.</p>
    </>}
    {!onlySaved && <Collections filters={filters} popular={popular} />}
    {base.length > 0 && <>
      <Finder query={query} change={change} autoFocus={!onlySaved && !popular} />
      {title && <div className="suggest">Looking for the film? <a href={sceneLink(title)}>{title.film} ({title.year})</a></div>}
      {!onlySaved && !popular && !city && <div className="suggest">Try {['Chicago', 'Sri Lanka', 'Singapore', 'Bangkok', 'Paris', 'Tokyo'].map(place =>
        <button key={place} onClick={() => change({query: place})} aria-pressed={query === place}>{place}</button>)}
      </div>}
      <FilterBar filters={filters} change={change} clear={clearFilters} />
      {ranked && <p className="chart-note" role="status">
        {chartCount} {chartCount === 1 ? 'film' : 'films'} from the IMDb Top {imdb} · <a href={chartSource} target="_blank" rel="noreferrer">{chartDate} snapshot</a>
      </p>}
    </>}
    {popular && <p className="library-note">Each guide links to a fan example or visitor story. A higher score means an easier shot.</p>}
    {ease === 'easy' && results.length > 0 && <p>Rated 4 or 5 for ease. Check each guide for timing and access.</p>}
    <Results key={`${onlySaved}/${done}/${popular}/${remaining}`} films={films} results={results} ranked={ranked}
      saved={saved} toggleSaved={toggleSaved} completed={completed} popular={popular} onlySaved={onlySaved} />
    {!results.length && <div className="empty">
      {matches.length ? <><p>No scenes match these filters.</p><button className="action" onClick={clearFilters}>Show all scenes</button></> :
        base.length ? <><p>No scenes match “{query}”.</p>{!onlySaved && !popular && <a className="check-requests" href={missingLink(filters)}>Check missing frames</a>}<button className="action" onClick={() => change({query: ''})}>Clear search</button></> :
        done ? <><p>Choose “Mark as recreated” on a guide after you take the shot.</p><a className="action" href="#index?popular=1">Find a pose</a></> :
        <><p>Use the bookmark on a scene to keep it here.</p><a href="#index" className="action">Browse all scenes</a></>}
    </div>}
  </main>
}
