import { useEffect, useState } from 'react'
import { ArrowLeft, BookOpen, Globe2, Bookmark, Search, Plus, Github } from 'lucide-react'
import { scenes } from './catalog'
import { countries, github, globeLink, region, route } from './atlas/discovery'
import { Explore } from './atlas/Explore'
import { Index } from './atlas/Index'
import { Copyright } from './guide/Copyright'
import { Guide } from './guide/Guide'
import { AddScene } from './contribute/AddScene'
import './style.css'

const storageKey = 'movie-scenes-irl.saved'
function loadBookmarks(): Set<string> {
  try {
    const values = JSON.parse(localStorage.getItem(storageKey) || '[]')
    return new Set(scenes.filter(s => Array.isArray(values) && values.includes(s.id)).map(s => s.id))
  } catch { return new Set() }
}

export default function App() {
  const [{ view, scene, query, framesOnly, easyOnly, report }, setRoute] = useState(() => route(location.hash))
  const [saved, store] = useState(loadBookmarks)
  const [volatile, warn] = useState(false)
  const [last, remember] = useState(scene)

  const change = (q: string, frames = framesOnly, easy = easyOnly) => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (easy) params.set('easy', '1')
    if (frames) params.set('frames', '1')
    history.replaceState(null, '', '#' + view + (params.size ? '?' + params.toString() : ''))
    setRoute(route(location.hash))
  }
  const toggle = () => {
    const next = new Set(saved)
    if (next.has(scene.id)) next.delete(scene.id)
    else next.add(scene.id)
    store(next)
    try { localStorage.setItem(storageKey, JSON.stringify([...next])) }
    catch { warn(true) }
  }
  useEffect(() => {
    const navigate = () => setRoute(route(location.hash))
    const shortcut = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]') || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      e.preventDefault()
      location.hash = '#index'
      document.getElementById('search')?.focus()
    }
    window.addEventListener('hashchange', navigate)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])
  useEffect(() => {
    if (view === 'scene' || view === 'globe') remember(scene)
    const title = view === 'copyright' ? 'Copyright & takedowns' : view === 'add' ? 'Add a scene' : view === 'scene' ? scene.film + ' · ' + region(scene) : view === 'saved' ? 'Saved' : view === 'index' ? 'Scene index' : ''
    document.title = (title && title + ' | ') + 'Movie Scenes IRL'
  }, [scene, view])
  useEffect(() => { window.scrollTo(0, 0) }, [view])

  const selection = { scene, saved: saved.has(scene.id), toggle }
  return <div className="page">
    <header className="mast">
      <a href="#globe" className="brand" aria-label="Movie Scenes IRL home">Movie Scenes <em>irl</em></a>
      <nav aria-label="Browse">
        <a href={globeLink(last)} aria-current={view === 'globe' ? 'page' : undefined}><Globe2 /> Globe</a>
        <a href="#index" aria-current={view === 'index' ? 'page' : undefined}><BookOpen /> Index</a>
        <a href="#saved" aria-current={view === 'saved' ? 'page' : undefined}><Bookmark /> Saved{saved.size > 0 && ` (${saved.size})`}</a>
      </nav>
      <a className="quick" href="#index" aria-label="Search" onClick={() => document.getElementById('search')?.focus()}>
        <Search /><span>Search films or places</span><kbd>/</kbd>
      </a>
    </header>
    {volatile && <div role="status">Your browser blocked storage. Bookmarks will last until you reload.</div>}
    {view === 'copyright' ? <Copyright scene={report} /> :
      view === 'add' ? <AddScene /> : view === 'scene' ? <Guide key={scene.id} {...selection} /> :
      view === 'globe' ? <Explore {...selection} /> :
      view === 'missing' ? <main className="directory"><h1>Scene unavailable</h1><a href="#index" className="action"><ArrowLeft /> Browse the index</a></main> :
      <Index saved={saved} onlySaved={view === 'saved'} query={query} framesOnly={framesOnly} easyOnly={easyOnly} change={change} />}
    <footer>
      <a href="#index">{scenes.length} scenes · {countries.size} countries &amp; territories</a>
      <span><a href="https://metatake.net/">Metatake</a> · <a href="https://moviemaps.org/">MovieMaps</a> · <a href="https://movieloci.com/">Movieloci</a> · <a href={github + '/blob/main/ATTRIBUTION.md'}>All credits</a> · <a href={view === 'scene' ? '#copyright/' + scene.id : '#copyright'}>Copyright &amp; takedowns</a></span>
      <a href="#add"><Plus /> Add a scene</a>
      <a href={github} aria-label="GitHub"><Github /></a>
    </footer>
  </div>
}
