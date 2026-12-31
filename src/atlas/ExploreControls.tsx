import { Search, X } from 'lucide-react'
import { filterParams, type Filters } from './discovery'

export function missingLink(filters: Filters) {
  const params = filterParams({ ...filters, sort: undefined, quick: false, angle: [], ease: [], framesOnly: false })
  return '#index?missing=1' + (params.size ? '&' + params : '')
}

export function Collections({ filters, popular = false, research = false }: {
  filters: Filters
  popular?: boolean
  research?: boolean
}) {
  const params = filterParams(filters)
  return <div className="collections">
    <a href={params.size ? '#index?' + params : '#index'} aria-current={!popular && !research ? 'page' : undefined}>All scenes</a>
    <a href={'#index?popular=1' + (params.size ? '&' + params : '')} aria-current={popular ? 'page' : undefined}>Popular reshoots</a>
    <a href={missingLink(filters)} aria-current={research ? 'page' : undefined}>Missing frames</a>
  </div>
}

export function Finder({ query, change, autoFocus = false, placeholder = 'Search cities, films or years' }: {
  query: string
  change: (patch: Partial<Filters>) => void
  autoFocus?: boolean
  placeholder?: string
}) {
  return <div className="finder">
    <Search />
    <input id="search" type="text" autoFocus={autoFocus} value={query} aria-label="Search films and places"
      placeholder={placeholder} onChange={e => change({query: e.target.value})} />
    {query && <button className="round" aria-label="Clear search" onClick={() => {
      change({query: ''})
      document.getElementById('search')?.focus()
    }}><X /></button>}
  </div>
}
