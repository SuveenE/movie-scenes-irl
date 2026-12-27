import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { github, sceneLink } from '../atlas/discovery'
import type { Listing } from '../catalog'
import './copyright.css'

export function Copyright({ scene }: { scene?: Listing }) {
  const guide = scene ? scene.film + ' (' + scene.year + ') · ' + sceneLink(scene) : ''
  const params = new URLSearchParams({ template: 'copyright.yml' })
  if (scene) {
    params.set('title', '[Rights] ' + scene.film + ' (' + scene.year + ')')
    params.set('guide', guide)
  }
  const notice = [
    'Guide or file — ' + (guide || 'enter the scene ID or public link'),
    'Material — film image, location photo, text or other',
    'Work and my connection to it — ',
    'What I would like removed or corrected — ',
  ].join('\n')
  return <main className="directory policy">
    <a className="return" href={scene ? sceneLink(scene) : '#index'}>
      <ArrowLeft /> {scene ? scene.film : 'Scene index'}
    </a>
    <h1>Copyright &amp; takedowns</h1>
    <p>Movie Scenes IRL is a free, ad-free guide to filming locations. We use up to one film image per guide to study the composition. When photo terms are unclear, we show a map and link to the publisher.</p>
    <h2>Report a rights concern</h2>
    {scene && <p className="subject">{scene.film} ({scene.year}) · {scene.place}</p>}
    <p>Tell us which image or passage concerns you, how you’re connected to the work and what you want removed or corrected. A public source link helps. Leave out personal details, attachments and confidential documents.</p>
    <a className="action" href={github + '/issues/new?' + params} target="_blank" rel="noreferrer">
      Open the GitHub form <ArrowUpRight />
    </a>
    <p className="access">GitHub issues and replies are public. You need a GitHub account to submit the form. If you can’t open it, copy the notice below and send it to the person who shared this copy of the atlas.</p>
    <details>
      <summary>Copy a notice</summary>
      <textarea aria-label="Rights notice" readOnly value={notice} rows={6} onFocus={e => e.target.select()} />
    </details>
    <h2>What happens next</h2>
    <p>We review reports promptly and can take an image down while we check its source and terms. We’ll reply in the issue with any questions and the outcome. To ask for another review, add supporting information there.</p>
    <h2>What you can reuse</h2>
    <p>The <a href={github + '/blob/main/LICENSE'}>MIT license</a> covers our code. Our original commentary is <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Credit Movie Scenes IRL contributors and indicate changes.</p>
    <p>Film images and photographs belong to their respective rights holders. Each caption links to its source. Production credits identify contributors to a film. Ownership may have changed. Check the <a href={github + '/blob/main/ATTRIBUTION.md'}>individual terms</a> before reusing an image or a record.</p>
    <p>We rely on permission, an applicable license or a legal exception such as fair use for commentary where it applies. Free access and attribution alone don’t grant permission. <a href={github + '/blob/main/COPYRIGHT.md'}>Read the full policy</a>.</p>
  </main>
}
