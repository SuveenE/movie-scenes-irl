import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, Bookmark, CircleCheck, LocateFixed, SlidersHorizontal } from 'lucide-react'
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
import { alphabetical, angleLabels, cityPriority, filterParams, location, sceneLink, sceneTotal, sequence, type Filters } from './discovery'
import { Nearby, useNearby, type Distances } from './Nearby'
import { CityTrip, SavedTrips } from '../trips/Entry'
import { Passport } from '../trips/Passport'
import './discovery.css'

type Props = {
  saved: Set<string>
  toggleSaved: (id: string) => void
  completed: Set<string>
  popular: boolean
  done: boolean
  country?: string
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
  const [failed, setFailed] = useState(false)
  if (!url || failed) return <MapThumbnail scene={scene} />
  return <span className="thumb">
    <img key={url} loading="lazy" alt="" src={url} onError={() => setFailed(true)} />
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
  local: boolean
  distances?: Distances
  radius: number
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

function Results({ local, distances, radius, results, ranked, saved, toggleSaved, completed, popular, onlySaved }: ResultsProps) {
  const anchor = useRef<{hash: string; top: number; limit: number; nearby: boolean} | undefined>(history.state?.atlasResult)
  const [limit, setLimit] = useState(() => anchor.current?.limit || pageSize)
  const more = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const total = results.length

  useLayoutEffect(() => {
    const saved = anchor.current
    if (!saved || (!!distances !== !!saved.nearby)) return
    const frame = requestAnimationFrame(() => {
      const link = list.current?.querySelector<HTMLAnchorElement>('a[href="' + CSS.escape(saved.hash) + '"]')
      if (!link) return
      link.focus({preventScroll: true})
      window.scrollBy(0, link.getBoundingClientRect().top - saved.top)
    })
    return () => cancelAnimationFrame(frame)
  }, [distances])

  function remember(e: React.MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !(e.target instanceof Element)) return
    const link = e.target.closest<HTMLAnchorElement>('a[href^="#scene/"]')
    if (!link) return
    const atlasResult = {hash: link.hash, top: link.getBoundingClientRect().top, limit, nearby: !!distances, radius}
    history.replaceState({...history.state, atlasResult}, '')
  }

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

  return <>
    {local ? <ul ref={list} onClick={remember} className="city-results">
      {results.slice(0, limit).map((s, index) => {
        const km = distances?.get(s.id)
        return <li className="city-stop" key={s.id} aria-posinset={index + 1} aria-setsize={total}>
          <a href={sceneLink(s)} onFocus={() => warmGuide(s)} onPointerEnter={e => { if (e.pointerType === 'mouse') warmGuide(s) }}>
            <Thumbnail scene={s} />
            <span className="shot">
              <strong>{s.scene}</strong> {completed.has(s.id) && <CircleCheck size={16} aria-label="Recreated" />}
              <span className="shot-film"><FilmTitle scene={s} ranked={ranked} /></span>
              <small>{km !== undefined && <b>{km.toFixed(1)} km · </b>}{distances ? location(s) : s.place}</small>
            </span>
            <span className="shot-info">
              <Ease scene={s} compact />
              <small>{s.angle ? angleLabels[s.angle] : 'See source'}</small>
            </span>
          </a>
          <BookmarkButton scene={s} saved={saved.has(s.id)} toggle={() => toggleSaved(s.id)}
            label={(saved.has(s.id) ? 'Unsave ' : 'Save ') + s.film + ' at ' + s.place} />
        </li>
      })}
    </ul> :
    <ul ref={list} onClick={remember} className={popular || onlySaved ? 'results scene-cards' : 'results'}>
      {results.slice(0, limit).map((s, index) => <SceneRow key={s.id} scene={s} ranked={ranked}
        saved={saved.has(s.id)} completed={completed.has(s.id)} popular={popular} position={index + 1} total={total} />)}
    </ul>}
    {limit < total && <button ref={more} className="action" onClick={loadMore}>Show more results</button>}
  </>
}

function LocalFilters({ filters, change, clear, count }: Pick<Props, 'filters' | 'change'> & { clear: () => void; count: number }) {
  const {ease, decade, angle, imdb, sort, framesOnly} = filters
  const active = [ease.length, decade.length, angle.length, imdb, sort, framesOnly].filter(Boolean).length
  const [open, setOpen] = useState(!!active)
  return <>
    <div className="local-filters">
      <button aria-pressed={!filters.quick} onClick={() => change({quick: false})}>All scenes</button>
      <button aria-pressed={!!filters.quick} onClick={() => change({quick: true})}>Quick picks <small aria-hidden="true">{count}</small></button>
      <button aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal /> Filters{active ? ' (' + active + ')' : ''}</button>
    </div>
    {open && <>
      <FilterBar local filters={filters} change={change} clear={clear} />
      <Collections filters={filters} />
    </>}
  </>
}

export function Index(props: Props) {
  return <Directory key={props.onlySaved ? 'saved' : props.popular ? 'popular' : 'all'} {...props} />
}

function Directory({ saved, toggleSaved, completed, onlySaved, done, country, popular, filters, change }: Props) {
  const { query, ease, imdb } = filters
  const explore = !onlySaved && !popular
  const nearby = useNearby()
  const {distances, radius} = nearby
  const ranked = !!imdb
  const remaining = filterParams(filters).toString()
  const clearFilters = () => change({ quick: false, ease: [], decade: [], angle: [], imdb: undefined, sort: undefined, framesOnly: false })
  const library = done ? completed : saved
  const base = onlySaved ? alphabetical.filter(s => library.has(s.id))
    : popular ? sequence.filter(s => s.recreation) : alphabetical
  const area = distances ? base.filter(s => distances.get(s.id)! <= radius)
    : country ? base.filter(s => s.country === country) : base
  const matches = search(area, query)
  const results = filterScenes(matches, filters, imdbRank)
  const city = explore && !distances ? destination(query) : undefined
  const local = !!city || !!distances
  if (!filters.sort && !ranked) {
    if (distances) results.sort((a, b) => distances.get(a.id)! - distances.get(b.id)!)
    else if (city) results.sort((a, b) => cityPriority(a) - cityPriority(b))
  }
  const films = local || ranked ? new Set(results.map(s => s.imdb ?? s.film + '|' + s.year)).size : 0
  const cityName = city && normalize(city.city)
  const title = cityName && !city.term && alphabetical.find(s => normalize(s.film) === cityName && !matches.includes(s))
  const savedHere = city && matches.filter(s => saved.has(s.id)).length
  return <main className={local ? 'directory local-directory' : 'directory'}>
    {local ? <div className="city-heading">
      <div>
        {city && city.city !== city.country && <small className="country">{city.country}</small>}
        <h1 className="destination">{city?.city ?? 'Near me'} <span className="year">
          {films} {films === 1 ? 'film' : 'films'} · {results.length} {results.length === 1 ? 'scene' : 'scenes'}
        </span></h1>
      </div>
      {!!savedHere && <a className="saved-here" href={'#saved?' + new URLSearchParams({ q: query })}>Saved here ({savedHere})</a>}
    </div> :
      <h1>{onlySaved ? 'My scenes' : popular ? 'Popular reshoots' : 'Explore'} <span className="year">{!onlySaved && !popular && results.length === alphabetical.length ? sceneTotal : results.length}</span></h1>}
    {onlySaved && <>
      <div className="library-tabs">
        <a href={remaining ? `#saved?${remaining}` : "#saved"} aria-current={!done ? 'page' : undefined}><Bookmark /> Saved <strong>{saved.size}</strong></a>
        <a href={remaining ? `#saved?done=1&${remaining}` : "#saved?done=1"} aria-current={done ? 'page' : undefined}><CircleCheck /> Recreated <strong>{completed.size}</strong></a>
      </div>
      {done ? <Passport completed={completed} selected={country} /> : <SavedTrips saved={saved} />}
      <p className="library-note">Kept in this browser. Your photos stay on your device.</p>
    </>}
    {!onlySaved && !local && <Collections filters={filters} popular={popular} />}
    {base.length > 0 && <>
      <div className="search-row">
        <Finder query={query} change={change} autoFocus={explore && !history.state?.atlasResult} />
        {explore && <button className="locate" aria-pressed={!!distances || nearby.pending} onClick={nearby.toggle}>
          <LocateFixed /> {nearby.pending ? 'Cancel' : 'Near me'}
        </button>}
      </div>
      {explore && <Nearby {...nearby} />}
      {title && <div className="suggest">Looking for the film? <a href={sceneLink(title)}>{title.film} ({title.year})</a></div>}
      {explore && !local && <div className="suggest">Try {['Chicago', 'Sri Lanka', 'Singapore', 'Bangkok', 'Paris', 'Tokyo'].map(place =>
        <button key={place} onClick={() => change({query: place})} aria-pressed={query === place}>{place}</button>)}
      </div>}
      {city && !city.term && <CityTrip city={city.city} country={city.country} />}
      {local ? <LocalFilters count={results.filter(s => s.quick).length} filters={filters} change={change} clear={clearFilters} /> :
        <FilterBar filters={filters} change={change} clear={clearFilters} />}
      {filters.quick && <p className="nearby-note">Ease 4 or 5, a matching or similar angle, and a camera overlay.</p>}
      {ranked && <p className="chart-note" role="status">
        {films} {films === 1 ? 'film' : 'films'} from the IMDb Top {imdb} · <a href={chartSource} target="_blank" rel="noreferrer">{chartDate} snapshot</a>
      </p>}
    </>}
    {popular && <p className="library-note">Each guide links to a fan example or visitor story. A higher score means an easier shot.</p>}
    {ease === 'easy' && results.length > 0 && <p>Rated 4 or 5 for ease. Check each guide for timing and access.</p>}
    <Results key={`${onlySaved}/${done}/${country}/${popular}/${remaining}/${distances ? radius : 0}`} local={local} distances={distances} radius={radius} results={results} ranked={ranked}
      saved={saved} toggleSaved={toggleSaved} completed={completed} popular={popular} onlySaved={onlySaved} />
    {!results.length && <div className="empty">
      {distances && !area.length ? <><p>No scenes within {radius} km. Try a wider radius or search a city.</p>
        <button className="action" onClick={nearby.toggle}>Search everywhere</button></> :
        matches.length ? <><p>No scenes match these filters.</p><button className="action" onClick={clearFilters}>Show all scenes</button></> :
        country && !area.length ? <p>No completed scenes in {country}. <a href="#saved?done=1">Show all countries</a></p> :
        base.length ? <><p>No scenes match “{query}”.</p>{explore && !distances && <a className="check-requests" href={missingLink(filters)}>Check missing frames</a>}<button className="action" onClick={() => change({query: ''})}>Clear search</button></> :
        done ? <><p>Choose “Mark as recreated” on a guide after you take the shot.</p><a className="action" href="#index?popular=1">Find a pose</a></> :
        <><p>Use the bookmark on a scene to keep it here.</p><a href="#index" className="action">Browse all scenes</a></>}
    </div>}
  </main>
}
