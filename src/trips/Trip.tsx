import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, Copy, Pencil } from 'lucide-react'
import { BookmarkButton } from '../atlas/Explore'
import { scenes } from '../catalog'
import { useGuide, warmGuide } from '../catalog/useGuide'
import { Guide } from '../guide/Guide'
import { Editor } from './Editor'
import { Offline } from './Offline'
import { directions, readTrip, stopLink } from './itinerary'
import './trip.css'

const catalog = new Map(scenes.map(s => [s.id, s]))
type Itinerary = NonNullable<ReturnType<typeof readTrip>>
type Props = {
  hash: string
  saved: Set<string>
  completed: Set<string>
  toggleSaved: (id: string) => void
  toggleDone: (id: string) => void
}

function CopyTrip({ trip: { walk, link } }: { trip: Itinerary }) {
  const [state, setState] = useState<'ready' | 'copied' | 'manual'>('ready')
  const url = location.origin + (walk ? '/walks/' + walk.slug + '/' : '/' + link)
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch { setState('manual') }
  }
  if (state === 'manual') return <input aria-label="Trip link" readOnly autoFocus onFocus={e => e.target.select()} value={url} />
  return <button onClick={copy} aria-live="polite">
    {state === 'copied' ? <><Check /> Copied</> : <><Copy /> Copy trip</>}
  </button>
}

function Stops({ trip: { active, items, walk, link }, completed }: { trip: Itinerary; completed: Set<string> }) {
  const rail = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const list = rail.current
    const item = list?.children[active] as HTMLElement
    if (list && item) list.scrollLeft = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2
  }, [active, link])
  return <ol ref={rail} aria-label="Trip stops" className="trip-stops">
    {items.map((s, i) => <li key={s.id}>
      <a href={stopLink(link, i)} aria-current={i === active ? 'step' : undefined}
        title={s.film + ' · ' + s.place}
        aria-label={'Stop ' + (i + 1) + '. ' + s.film + ' at ' + s.place + (completed.has(s.id) ? '. Recreated' : '')}
        onFocus={() => warmGuide(s)} onPointerEnter={e => { if (e.pointerType === 'mouse') warmGuide(s) }}>
        <b>{completed.has(s.id) ? <Check /> : i + 1}</b>
        <span>{walk?.stops[i].name ?? s.place.split(',')[0]}</span>
      </a>
    </li>)}
  </ol>
}

function TripView({ trip, saved, completed, toggleSaved, toggleDone, edit }: Props & { trip: Itinerary; edit: () => void }) {
  const { items, active, walk, link } = trip
  const item = items[active]
  const { guide, failed } = useGuide(item)
  const legs = directions(items, !!walk)
  const allSameCity = items.every(s => s.city === item.city && s.country === item.country)
  const selection = { saved: saved.has(item.id), toggle: () => toggleSaved(item.id) }
  useEffect(() => { window.scrollTo(0, 0) }, [active, link])
  return <main className="trip">
    <header className="trip-heading">
      <div>
        <small>{walk?.area ?? (allSameCity ? item.city : 'Custom trip')} · Stop {active + 1} of {items.length}</small>
        <h1>{walk ? walk.city + ' film walk' : 'My film trip'}</h1>
      </div>
      {legs.length > 0 && <div className="trip-maps">
        {legs.map(({ from, to, href }) => <a key={from} href={href} target="_blank" rel="noreferrer">
          {legs.length > 1 ? 'Stops ' + from + '–' + to : walk ? 'Map walk' : 'Directions'} <ArrowUpRight />
        </a>)}
      </div>}
    </header>
    <Stops trip={trip} completed={completed} />
    <div className="trip-tools">
      {legs.length > 0 && <p>{walk ? 'Suggested walk' : 'Your route'} · Route and access unverified</p>}
      <button onClick={edit} aria-label="Edit trip"><Pencil /> Edit</button>
      <CopyTrip key={link} trip={trip} />
      <Offline items={items} />
      <BookmarkButton scene={item} {...selection} />
    </div>
    {guide ? <Guide key={guide.id} embedded scene={guide} {...selection}
      completed={completed.has(item.id)} toggleDone={() => toggleDone(item.id)} /> :
      <p role="status">{failed ? <>This stop couldn’t load. <button onClick={() => location.reload()}>Try again</button></> : 'Loading ' + item.film + '…'}</p>}
    {items[active + 1] && <a className="trip-next" href={stopLink(link, active + 1)}>
      Next stop · {items[active + 1].film} <ArrowRight />
    </a>}
  </main>
}

export function Trip(props: Props) {
  const { hash, saved } = props
  const trip = useMemo(() => readTrip(hash, catalog), [hash])
  const [editing, edit] = useState(false)
  useEffect(() => { edit(false) }, [hash])
  if (hash === '#trip/new' || editing) return <Editor saved={saved} initial={trip?.items ?? []} close={() => edit(false)} />
  if (!trip) return <main className="directory">
    <h1>This trip isn’t available</h1>
    <p>The link may be incomplete or a stop may have been removed.</p>
    <a className="action" href="#trip/new">Plan a trip</a>
  </main>
  return <TripView {...props} trip={trip} edit={() => edit(true)} />
}
