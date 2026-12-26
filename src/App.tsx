import { useState } from 'react'
import { scenes, search } from './catalog'

export default function App() {
  const [query, setQuery] = useState('')
  return <main>
    <h1>Movie Scenes IRL</h1>
    <input type="search" aria-label="Search films and places" value={query} onChange={e => setQuery(e.target.value)} />
    <ul>{search(scenes, query).map(s => <li key={s.id}>
      <a href={s.source}>{s.film} ({s.year}) · {s.place}, {s.country}</a>
    </li>)}</ul>
  </main>
}
