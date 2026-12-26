import { ArrowUpRight, Plus } from 'lucide-react'
import { useState } from 'react'
import data from '../../research/films.json'
import { scenes } from '../catalog'
import { chartDate, chartSource, imdbRank } from '../catalog/chart'
import { findRequests, locationSource, suggestionLink, type FilmRequest } from '../catalog/research'
import { Collections, Finder } from './ExploreControls'
import { FilterBar } from './FilterBar'
import type { Filters } from './discovery'
import './research.css'

const published = new Set(scenes.map(scene => scene.imdb))
const requests = data.filter(row => !published.has(row.imdb))
const pageSize = 40

function Requests({ rows }: {rows: FilmRequest[]}) {
  const [limit, setLimit] = useState(pageSize)
  return <>
    <ul className="request-list">
      {rows.slice(0, limit).map(row => {
        const rank = imdbRank(row.imdb)
        return <li key={row.imdb}>
          <div>
            {rank && <span className="chart-rank">IMDb #{rank}</span>}
            <a className="request-title" target="_blank" rel="noreferrer" href={'https://www.imdb.com/title/' + row.imdb + '/'}>
              {row.film} <span>{row.year}</span>
            </a>
            {row.place && <a className="request-place" href={locationSource(row)} target="_blank" rel="noreferrer">
              {row.place} <ArrowUpRight aria-hidden="true" />
            </a>}
          </div>
          <a href={row.frames ?? row.trailer} target="_blank" rel="noreferrer">
            {row.frames ? 'View gallery' : 'Watch trailer'} <ArrowUpRight aria-hidden="true" />
          </a>
          <a href={suggestionLink(row)} target="_blank" rel="noreferrer"><Plus aria-hidden="true" /> Suggest a frame</a>
        </li>
      })}
    </ul>
    {limit < rows.length && <button className="action" onClick={() => setLimit(limit + pageSize)}>
      Show {Math.min(pageSize, rows.length - limit)} more films
    </button>}
  </>
}

export function MissingFrames({ filters, change }: {
  filters: Filters
  change: (patch: Partial<Filters>) => void
}) {
  const { query, decade, imdb } = filters
  const rows = findRequests(requests, query, decade, imdb)
  const reset = { decade: [], imdb: undefined }
  return <main className="directory research">
    <h1>Missing frames <span className="year">{rows.length}</span></h1>
    <Collections filters={filters} research />
    <p>Can you match a frame to a filming location? Check the suggested place and share links to the shot and a photo from the same angle.</p>
    <Finder query={query} change={change} autoFocus placeholder="Search films, places or years" />
    <FilterBar filters={filters} change={change} clear={() => change(reset)} research />
    <p role="status" className="chart-note">
      {rows.length} {rows.length === 1 ? 'film' : 'films'} {imdb ? 'in the IMDb Top ' + imdb : '· IMDb Top 250 first'}
      {' · '}<a href={chartSource} target="_blank" rel="noreferrer">{chartDate} snapshot</a>
    </p>
    {rows.length ? <Requests key={JSON.stringify([query, decade, imdb])} rows={rows} /> :
      <div className="empty">
        <p>No missing frames match these filters.</p>
        <button className="action" onClick={() => change({...reset, query: ''})}>Show all requests</button>
      </div>}
  </main>
}
