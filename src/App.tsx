import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, CodeXml, Globe2, Bookmark, Search, Plus, Github } from 'lucide-react'
import { destination } from './catalog'
import { walks } from './trips/walks'
import { useGuide } from './catalog/useGuide'
import { filterParams, github, globeLink, newScene, region, route, type Filters } from './atlas/discovery'
import { Explore } from './atlas/Explore'
import { Index } from './atlas/Index'
import { Copyright } from './guide/Copyright'
import { Developer } from './developer/Developer'
import { Guide, GuideTools } from './guide/Guide'
import { AtlasCredits } from './guide/GuideDetails'
import { useCollection } from './atlas/useCollection'
import './style.css'

function LoadFailure() {
  return <main className="directory" role="alert">
    <p>This page couldn’t load.</p>
    <button className="action" onClick={() => location.reload()}>Reload page</button>
  </main>
}

const Trip = lazy(() => import('./trips/Trip').then(m => ({ default: m.Trip }), () => ({ default: LoadFailure })))
const AddScene = lazy(() => import('./contribute/AddScene').then(m => ({ default: m.AddScene }), () => ({ default: LoadFailure })))
const MissingFrames = lazy(() => import('./atlas/MissingFrames').then(m => ({ default: m.MissingFrames }), () => ({ default: LoadFailure })))

function readPage() {
  const hash = location.hash || (location.pathname !== '/' && document.getElementById('root')?.dataset.initialRoute) || ''
  return { ...route(hash), hash }
}

export default function App() {
  const [{ view, scene, filters, report, popular, research, done, country, hash }, setRoute] = useState(readPage)
  const saved = useCollection('saved')
  const completed = useCollection('completed')
  const total = new Set([...saved.items, ...completed.items]).size
  const [last, remember] = useState(scene)

  const change = (patch: Partial<Filters>) => {
    const params = filterParams({ ...filters, ...patch })
    if (research) params.set('missing', '1')
    if (popular) params.set('popular', '1')
    if (done) params.set('done', '1')
    if (country) params.set('country', country)
    history.replaceState(null, '', '/#' + view + (params.size ? '?' + params.toString() : ''))
    setRoute(readPage())
  }
  useEffect(() => {
    const navigate = () => {
      if (location.hash && location.pathname !== '/') history.replaceState(history.state, '', '/' + location.hash)
      const next = readPage()
      setRoute(previous => previous.hash === next.hash ? previous : next)
    }
    const shortcut = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]') || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      e.preventDefault()
      const field = document.getElementById('search')
      if (field) field.focus()
      else location.hash = '#index'
    }
    window.addEventListener('popstate', navigate)
    window.addEventListener('hashchange', navigate)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('popstate', navigate)
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])
  useEffect(() => {
    if (view === 'scene' || view === 'globe') remember(scene)
    const city = view === 'index' && !research && !popular && destination(filters.query)
    const walk = view === 'trip' && walks.find(w => '#trip/' + w.slug === hash.split('?')[0])
    const title = walk ? walk.city + ' film walk' : view === 'trip' ? 'Film trip' : research ? 'Missing frames' : city ? 'Filmed in ' + city.city : view === 'developer' ? 'Developer' : view === 'copyright' ? 'Copyright & takedowns' : view === 'add' ? 'Add a scene' : view === 'scene' ? scene.film + ' · ' + region(scene) : done ? 'Recreated' : view === 'saved' ? 'Saved' : popular ? 'Popular reshoots' : view === 'index' ? 'Explore' : ''
    document.title = (title && title + ' | ') + 'Movie Scenes IRL'
  }, [scene, view, hash, popular, research, done, filters.query])
  useEffect(() => {
    if (!history.state?.atlasResult) window.scrollTo(0, 0)
  }, [view, research])

  const { guide, failed } = useGuide(view === 'scene' || view === 'globe' ? scene : undefined)
  const loading = <main className="directory" role="status">Loading…</main>
  const selection = { scene, saved: saved.items.has(scene.id), toggle: () => saved.toggle(scene.id) }
  const developer = <a className="developer-link" href="#developer" aria-current={view === 'developer' ? 'page' : undefined}><CodeXml /> Developer</a>

  function currentPage() {
    if (view === 'trip') return <Trip hash={hash} saved={saved.items} completed={completed.items}
      toggleSaved={saved.toggle} toggleDone={completed.toggle} />
    if (view === 'developer') return <Developer />
    if (view === 'copyright') return <Copyright scene={report} />
    if (view === 'add') return <AddScene />
    if (view === 'scene') {
      if (!guide) return failed ? <LoadFailure /> : loading
      return <Guide key={scene.id} {...selection} scene={guide}
        completed={completed.items.has(scene.id)} toggleDone={() => completed.toggle(scene.id)} />
    }
    if (view === 'globe') return <Explore {...selection} guide={guide} failed={failed} />
    if (view === 'missing') return <main className="directory">
      <h1>Scene unavailable</h1><a href="#index" className="action"><ArrowLeft /> Explore scenes</a>
    </main>
    if (research) return <MissingFrames filters={filters} change={change} />
    return <Index saved={saved.items} toggleSaved={saved.toggle} completed={completed.items} popular={popular} done={done} country={country}
      onlySaved={view === 'saved'} filters={filters} change={change} />
  }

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
    <Suspense fallback={loading}>{currentPage()}</Suspense>
    <footer className={view === 'scene' ? 'guide-footer' : undefined}>
      {view === 'scene' ? <div className="guide-feedback">
        <a href={newScene + '&title=' + encodeURIComponent('Correction for ' + scene.film)}>Suggest a correction <ArrowUpRight /></a>
        <a href={'#copyright/' + scene.id}>Report a rights concern</a>
      </div> : <span><AtlasCredits /> · <a href={view === 'globe' ? '#copyright/' + scene.id : '#copyright'}>Copyright &amp; takedowns</a></span>}
      {view === 'scene' && developer}
      {view !== 'scene' && <a href={__DEV__ ? 'https://moviescenesirl.suveenellawela.com/cities/' : '/cities/'}>Cities</a>}
      <a href="#add"><Plus /> Add a scene</a>
      <a href={github} aria-label="GitHub"><Github /></a>
    </footer>
  </div>
}
