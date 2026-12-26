import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowUpRight, Download, Pencil } from 'lucide-react'
import { scenes } from '../catalog'
import type { Scene } from '../catalog'
import { sceneSchema } from '../catalog/schema'
import { Ease } from '../atlas/Ease'
import { github, newScene, location } from '../atlas/discovery'
import './form.css'

function slug(value: string) {
  return value.normalize('NFKD').toLowerCase().replace(/\p{Mark}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function AddScene() {
  const [draft, setDraft] = useState<Scene>()
  const [error, show] = useState('')
  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const read = (key: string) => String(form.get(key) || '').trim()
    const id = slug([read('film'), read('year'), read('place')].join(' '))
    const result = sceneSchema.safeParse({
      id, film: read('film'), year: Number(read('year')), place: read('place'),
      city: read('city'), country: read('country'), lat: Number(read('lat')), lon: Number(read('lon')),
      ease: Number(read('ease')),
      scene: read('scene'), description: read('description'), source: read('source'),
      hint: read('hint') || undefined, caution: read('caution') || undefined, shot: read('shot') || undefined,
    })
    if (!result.success) {
      const issue = result.error.issues[0]
      show(`Check ${issue.path.join(' ')}. ${issue.message}`)
    } else if (scenes.some(s => s.id === id || (s.film.toLowerCase() === result.data.film.toLowerCase() &&
      s.year === result.data.year && s.place.toLowerCase() === result.data.place.toLowerCase()))) {
      show('This film and place are already listed. Suggest a correction on the scene page.')
    } else {
      show('')
      setDraft(result.data)
    }
  }
  const json = JSON.stringify(draft, null, 2) + '\n'
  return <main className="directory contribute">
    <h1>Add a scene</h1>
    <p>Know a filming spot? Make a catalog file here, or <a href={newScene}>suggest a place on GitHub <ArrowUpRight /></a>. A link to the source is enough. Leave copyrighted stills out of your submission.</p>
    <form hidden={!!draft} onSubmit={preview}>
      <div className="fields">
        <label>Film<input name="film" required maxLength={120} /></label>
        <label>Year<input name="year" type="number" min={1888} max={2100} required /></label>
        <label className="wide">Filming location<input name="place" placeholder="Venue or landmark" required maxLength={90} /></label>
        <label>City<input name="city" required /></label>
        <label>Country or territory<input name="country" required /></label>
        <label>Latitude<input name="lat" type="number" min={-90} max={90} step="any" required /></label>
        <label>Longitude<input name="lon" type="number" min={-180} max={180} step="any" required /></label>
        <label className="wide">Scene title<input name="scene" required /></label>
        <label className="wide">Ease of recreation
          <select name="ease" required defaultValue="">
            <option value="" disabled>Choose a score</option>
            <option value="5">5 — Very easy with a phone</option>
            <option value="4">4 — A friend or a short wait</option>
            <option value="3">3 — Plan timing, tickets or props</option>
            <option value="2">2 — Difficult or approximate</option>
            <option value="1">1 — Unavailable on site</option>
          </select>
        </label>
        <label className="wide">What happens here?<textarea name="description" rows={3} required /></label>
        <label className="wide">Location source<input name="source" type="url" placeholder="https://" required /></label>
        <label className="wide">Scene comparison link (optional)<input name="shot" type="url" placeholder="https://" /></label>
        <label className="wide">Framing tip (optional)<input name="hint" placeholder="Which fixed landmarks line up?" /></label>
        <label className="wide">Access notes (optional)<input name="caution" placeholder="Public viewpoint, permits, closures or hazards" /></label>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="action" type="submit">Preview scene <ArrowUpRight /></button>
    </form>
    {draft && <section className="draft">
      <button onClick={() => setDraft(undefined)}><Pencil /> Edit details</button>
      <h2>{draft.film} <span className="year">{draft.year}</span></h2>
      <p>{location(draft)}</p>
      <Ease scene={draft} />
      <h3>{draft.scene}</h3>
      <p>{draft.description}</p>
      {draft.hint && <p>{draft.hint}</p>}
      {draft.caution && <p>{draft.caution}</p>}
      <a className="action" href={'data:application/json;charset=utf-8,' + encodeURIComponent(json)} download={draft.id + '.json'}><Download /> Download JSON</a>
      <p>Nothing has been submitted. Include this file under <code>data/community/</code> in a pull request or paste its contents into a <a href={newScene}>GitHub suggestion</a>.</p>
      <a href={github + '/blob/main/CONTRIBUTING.md'}>Contribution guide <ArrowUpRight /></a>
    </section>}
  </main>
}
