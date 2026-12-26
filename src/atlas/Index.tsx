import { ArrowUpRight, Bookmark, CircleCheck, Search, X } from 'lucide-react'
import { destination, normalize, search, seriesName } from '../catalog'
import type { Scene } from '../catalog'
import { locationImage } from './Media'
import { Ease } from './Ease'
import { BookmarkButton } from './Explore'
import { alphabetical, angleLabels, cityFilms, decades, filterParams, isEasyShot, location, sceneLink, sequence, type Filters } from './discovery'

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

function Thumbnail({ scene }: {scene: Scene}) {
  const url = locationImage(scene)
  return <span className="thumb">
    {url && <img key={url} loading="lazy" alt="" src={url} onError={e => { e.currentTarget.hidden = true }} />}
  </span>
}

function FilmTitle({ scene }: { scene: Scene }) {
  const series = seriesName(scene)
  return <><strong>{scene.film}</strong> <small>{scene.year}{series && !scene.film.includes(series) && ' · ' + series}</small></>
}

function CityResults({ films, saved, toggleSaved, completed }: Pick<Props, 'saved' | 'toggleSaved' | 'completed'> & { films: Scene[][] }) {
  function stop(s: Scene, lead = false) {
    return <div className="city-stop" key={s.id}>
      <a href={sceneLink(s)} aria-label={s.film + ' at ' + s.place}>
        <Thumbnail scene={s} />
        <span>{lead ? <FilmTitle scene={s} /> : <small>{s.scene}</small>}
          {completed.has(s.id) && <CircleCheck size={16} aria-label="Recreated" />}
        </span>
        <span>{s.place}<Ease scene={s} compact /></span>
      </a>
      <BookmarkButton scene={s} saved={saved.has(s.id)} toggle={() => toggleSaved(s.id)}
        label={(saved.has(s.id) ? 'Unsave ' : 'Save ') + s.film + ' at ' + s.place} />
    </div>
  }
  return <ul className="city-results">
    {films.map(([first, ...others]) => <li key={first.id}>
      {stop(first, true)}
      {others.length > 0 && <details>
        <summary>{others.length} more {others.length === 1 ? 'location' : 'locations'}</summary>
        {others.map(s => stop(s))}
      </details>}
    </li>)}
  </ul>
}

export function Index({ saved, toggleSaved, completed, onlySaved, done, popular, filters, change }: Props) {
  const { query, framesOnly, ease, decade, angle } = filters
  const remaining = filterParams(filters).toString()
  const clearFilters = () => change({ ease: undefined, decade: undefined, angle: undefined, framesOnly: false })
  const library = done ? completed : saved
  const base = onlySaved ? alphabetical.filter(s => library.has(s.id))
    : popular ? sequence.filter(s => s.recreation) : alphabetical
  const matches = search(base, query)
  const results = matches.filter(s =>
    (!framesOnly || s.frame || s.still?.kind === 'frame') &&
    (!angle || s.angle === angle) &&
    (ease === 'easy' ? isEasyShot(s) : !ease || s.ease === ease) &&
    (!decade || (s.year >= decade && s.year < decade + 10)))
  const city = onlySaved || popular ? undefined : destination(query)
  const films = city && cityFilms(results)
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
      <h1>{onlySaved ? 'My scenes' : popular ? 'Popular reshoots' : 'Scene index'} <span className="year">{results.length}</span></h1>}
    {onlySaved && <>
      <div className="library-tabs">
        <a href={remaining ? `#saved?${remaining}` : "#saved"} aria-current={!done ? 'page' : undefined}><Bookmark /> Saved <strong>{saved.size}</strong></a>
        <a href={remaining ? `#saved?done=1&${remaining}` : "#saved?done=1"} aria-current={done ? 'page' : undefined}><CircleCheck /> Recreated <strong>{completed.size}</strong></a>
      </div>
      <p className="library-note">Kept in this browser. Your photos stay on your device.</p>
    </>}
    {!onlySaved && (!city || matches.some(s => s.recreation)) && <div className="collections">
      <a href={remaining ? `#index?${remaining}` : "#index"} aria-current={!popular ? 'page' : undefined}>All scenes</a>
      <a href={remaining ? `#index?popular=1&${remaining}` : "#index?popular=1"} aria-current={popular ? 'page' : undefined}>Popular reshoots</a>
    </div>}
    {base.length > 0 && <>
      <div className="finder">
        <Search />
        <input id="search" type="text" autoFocus={!onlySaved && !popular} value={query} aria-label="Search films and places"
          placeholder="Search cities, films or years" onChange={e => change({query: e.target.value})} />
        {query && <button className="round" aria-label="Clear search" onClick={() => { change({query: ''}); document.getElementById('search')?.focus() }}><X /></button>}
      </div>
      {title && <div className="suggest">Looking for the film? <a href={sceneLink(title)}>{title.film} ({title.year})</a></div>}
      {!onlySaved && !popular && !city && <div className="suggest">Explore {['Chicago', 'Sri Lanka', 'Singapore', 'Bangkok', 'Paris', 'Tokyo'].map(place =>
        <button key={place} onClick={() => change({query: place})} aria-pressed={query === place}>{place}</button>)}
      </div>}
      <div className="index-filters">
        <label>Ease of recreation
          <select value={ease ?? ''} onChange={e => change({ease: e.target.value === 'easy' ? 'easy' : Number(e.target.value) || undefined})}>
            <option value="">All scores</option>
            <option value="easy">4–5 · Easy</option>
            {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} / 5{n === 5 ? ' · Easiest' : n === 1 ? ' · Hardest' : ''}</option>)}
          </select>
        </label>
        <label>Release decade
          <select value={decade ?? ''} onChange={e => change({decade: Number(e.target.value) || undefined})}>
            <option value="">All decades</option>
            {decades.map(year => <option key={year} value={year}>{year}s</option>)}
          </select>
        </label>
        <label>Location photo
          <select value={angle ?? ''} onChange={e => change({angle: (e.target.value || undefined) as Scene['angle']})}>
            <option value="">All angles</option>
            {Object.entries(angleLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={framesOnly} onChange={e => change({framesOnly: e.target.checked})} />
          Film frames only
        </label>
        {(framesOnly || ease || decade || angle) && <button className="reset-filters" onClick={clearFilters}>Clear filters</button>}
      </div>
    </>}
    {popular && <p className="library-note">Each guide links to a fan example or visitor story. A higher score means an easier shot.</p>}
    {ease === 'easy' && results.length > 0 && <p>Rated 4 or 5 for ease. Check each guide for timing and access.</p>}
    {films ? <CityResults films={films} saved={saved} toggleSaved={toggleSaved} completed={completed} /> :
    <ul className={popular || onlySaved ? 'results scene-cards' : 'results'}>
      {results.map(s => <li key={s.id}>
        <a href={sceneLink(s)}>
          <Thumbnail scene={s} />
          <span><FilmTitle scene={s} /> {saved.has(s.id) && <Bookmark size={14} fill="currentColor" aria-label="Saved" />}
            {completed.has(s.id) && <CircleCheck size={16} aria-label="Recreated" />}
            {popular && <span className="pose-title">{s.recreation?.title}</span>}
          </span>
          <span>{location(s)}<Ease scene={s} compact /></span>
          <ArrowUpRight />
        </a>
      </li>)}
    </ul>}
    {!results.length && <div className="empty">
      {matches.length ? <><p>No scenes match these filters.</p><button className="action" onClick={clearFilters}>Show all scenes</button></> :
        base.length ? <><p>No scenes match “{query}”.</p><button className="action" onClick={() => change({query: ''})}>Clear search</button></> :
        done ? <><p>Choose “Mark as recreated” on a guide after you take the shot.</p><a className="action" href="#index?popular=1">Find a pose</a></> :
        <><p>Use the bookmark on a scene to keep it here.</p><a href="#index" className="action">Browse all scenes</a></>}
    </div>}
  </main>
}
