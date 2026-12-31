import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, Plus, X } from 'lucide-react'
import { scenes, search, type Listing } from '../catalog'
import { maxStops, planLink } from './itinerary'

function Label({ scene }: { scene: Listing }) {
  return <span><strong>{scene.film} · {scene.year}</strong><small>{scene.place} · {scene.city}</small></span>
}

type Props = { initial: Listing[]; saved: Set<string>; close: () => void }

export function Editor({ initial, saved, close }: Props) {
  const [items, set] = useState(initial)
  const [query, change] = useState('')
  const [limit, show] = useState(8)
  const fromSaved = saved.size > 0 && !query.trim()
  const choices = fromSaved ? scenes.filter(s => saved.has(s.id)) : search(scenes, query)

  function move(index: number, to: number) {
    const next = items.slice()
    next.splice(to, 0, ...next.splice(index, 1))
    set(next)
  }

  function start() {
    location.hash = planLink(items)
    close()
  }

  return <main className="directory trip-editor">
    <h1>{initial.length ? 'Edit trip' : 'Plan a trip'}</h1>
    <p>Pick up to {maxStops} scenes in visiting order. Your trip link shares only the stops you choose.</p>
    <div className="trip-columns">
      <section>
        <label htmlFor="search">Find a scene</label>
        <input id="search" type="search" placeholder="Search all films, cities and places" value={query}
          onChange={e => { change(e.target.value); show(8) }} />
        {fromSaved && <p>From your saved scenes</p>}
        {!choices.length && <p>No matches. Try another film or city.</p>}
        {choices.slice(0, limit).map(s => <button className="trip-choice" key={s.id}
          disabled={items.includes(s) || items.length >= maxStops} onClick={() => set([...items, s])}>
          <Label scene={s} />{items.includes(s) ? <Check /> : <Plus />}
        </button>)}
        {choices.length > limit && <button className="trip-more" onClick={() => show(limit + 8)}>Show more scenes</button>}
      </section>
      <section aria-label="Chosen stops">
        <div className="trip-submit">
          <h2 aria-live="polite">{items.length} {items.length === 1 ? 'stop' : 'stops'}</h2>
          {initial.length ? <button onClick={close}>Cancel</button> : <a href="#saved">Cancel</a>}
          <button className="action" disabled={!items.length} onClick={start}>{initial.length ? 'Apply' : 'Start trip'}</button>
        </div>
        <ol>
          {items.map((s, i) => <li key={s.id}>
            <b>{i + 1}</b>
            <Label scene={s} />
            <button disabled={!i} aria-label={'Move stop ' + (i + 1) + ' up'} onClick={() => move(i, i - 1)}><ArrowUp /></button>
            <button disabled={i === items.length - 1} aria-label={'Move stop ' + (i + 1) + ' down'} onClick={() => move(i, i + 1)}><ArrowDown /></button>
            <button aria-label={'Remove stop ' + (i + 1)} onClick={() => set(items.filter(item => item !== s))}><X /></button>
          </li>)}
        </ol>
      </section>
    </div>
  </main>
}
