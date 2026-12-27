import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, CodeXml, Globe2, Bookmark, Search, Plus, Github } from 'lucide-react'
import { destination } from './catalog'
import { filterParams, github, globeLink, newScene, region, route, type Filters } from './atlas/discovery'
import { Explore } from './atlas/Explore'
import { MissingFrames } from './atlas/MissingFrames'
import { Index } from './atlas/Index'
import { Copyright } from './guide/Copyright'
import { Developer } from './developer/Developer'
import { Guide, GuideTools } from './guide/Guide'
import { AtlasCredits } from './guide/GuideDetails'
import { AddScene } from './contribute/AddScene'
import { useCollection } from './atlas/useCollection'
import './style.css'

export default function App() {
  const [{ view, scene, filters, report, popular, research, done }, setRoute] = useState(() => route(location.hash))
  const saved = useCollection('saved')
  const completed = useCollection('completed')
  const total = new Set([...saved.items, ...completed.items]).size
  const [last, remember] = useState(scene)

  const change = (patch: Partial<Filters>) => {
    const params = filterParams({ ...filters, ...patch })
    if (research) params.set('missing', '1')
    if (popular) params.set('popular', '1')
    if (done) params.set('done', '1')
    history.replaceState(null, '', '#' + view + (params.size ? '?' + params.toString() : ''))
    setRoute(route(location.hash))
  }
  useEffect(() => {
    const navigate = () => setRoute(route(location.hash))
    const shortcut = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]') || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      e.preventDefault()
      const field = document.getElementById('search')
      if (field) field.focus()
      else location.hash = '#index'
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
    const city = view === 'index' && !research && !popular && destination(filters.query)
    const title = research ? 'Missing frames' : city ? 'Filmed in ' + city.city : view === 'developer' ? 'Developer' : view === 'copyright' ? 'Copyright & takedowns' : view === 'add' ? 'Add a scene' : view === 'scene' ? scene.film + ' · ' + region(scene) : done ? 'Recreated' : view === 'saved' ? 'Saved' : popular ? 'Popular reshoots' : view === 'index' ? 'Explore' : ''
    document.title = (title && title + ' | ') + 'Movie Scenes IRL'
  }, [scene, view, popular, research, done, filters.query])
  useEffect(() => { window.scrollTo(0, 0) }, [view, research])

  const selection = { scene, saved: saved.items.has(scene.id), toggle: () => saved.toggle(scene.id) }
  const developer = <a className="developer-link" href="#developer" aria-current={view === 'developer' ? 'page' : undefined}><CodeXml /> Developer</a>
  return <div className="page">
    <header className={view === 'scene' ? 'mast scene-mast' : 'mast'}>
      <a href="#globe" className="brand" aria-label="Movie Scenes IRL home">Movie Scenes <em>irl</em></a>
      <nav aria-label="Browse">
        <a href={globeLink(last)} aria-current={view === 'globe' ? 'page' : undefined}><Globe2 /> {view === 'scene' ? 'Show on globe' : 'Globe'}</a>
        <a href="#index" aria-current={view === 'index' ? 'page' : undefined} aria-keyshortcuts="/" title="Explore (/)"><Search /> Explore</a>
        <a href={saved.items.size || !completed.items.size ? '#saved' : '#saved?done=1'} aria-current={view === 'saved' ? 'page' : undefined}><Bookmark /> Saved{total > 0 && ` (${total})`}</a>
      </nav>
      {view === 'scene' ? <GuideTools key={scene.id} {...selection} /> : developer}
    </header>
    {(saved.temporary || completed.temporary) && <div role="status">Storage unavailable. Changes last until you reload.</div>}
    {view === 'developer' ? <Developer /> : view === 'copyright' ? <Copyright scene={report} /> :
      view === 'add' ? <AddScene /> : view === 'scene' ? <Guide key={scene.id} {...selection} completed={completed.items.has(scene.id)} toggleDone={() => completed.toggle(scene.id)} /> :
      view === 'globe' ? <Explore {...selection} /> :
      view === 'missing' ? <main className="directory"><h1>Scene unavailable</h1><a href="#index" className="action"><ArrowLeft /> Explore scenes</a></main> :
      research ? <MissingFrames filters={filters} change={change} /> :
      <Index saved={saved.items} toggleSaved={saved.toggle} completed={completed.items} popular={popular} done={done}
        onlySaved={view === 'saved'} filters={filters} change={change} />}
    <footer className={view === 'scene' ? 'guide-footer' : undefined}>
      {view === 'scene' ? <div className="guide-feedback">
        <a href={newScene + '&title=' + encodeURIComponent('Correction for ' + scene.film)}>Suggest a correction <ArrowUpRight /></a>
        <a href={'#copyright/' + scene.id}>Report a rights concern</a>
      </div> : <span><AtlasCredits /> · <a href={view === 'globe' ? '#copyright/' + scene.id : '#copyright'}>Copyright &amp; takedowns</a></span>}
      {view === 'scene' && developer}
      <a href="#add"><Plus /> Add a scene</a>
      <a href={github} aria-label="GitHub"><Github /></a>
    </footer>
  </div>
}
