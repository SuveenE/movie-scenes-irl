import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { SpotPicker } from './SpotPicker'
import { github } from '../atlas/discovery'
import type { Scene } from '../catalog'

export function Community({ scene, completed, suggest }: { scene: Scene; completed: boolean; suggest: boolean }) {
  const [correction, setCorrection] = useState(suggest)
  const spot = completed && correction
  const type = spot ? 'Camera position' : 'Fan recreation'
  return <>
    <div>
      <h2>From the community</h2>
      <div className="pose-sources">
        {scene.recreation && <a href={scene.recreation.source} target="_blank" rel="noreferrer">
          Fans at this location <ArrowUpRight />
        </a>}
        <a href="#index?popular=1">Popular reshoots</a>
      </div>
      {spot ? <p>Help the next visitor line up the shot. Tell us where you stood and link a public source for review.</p> :
        <p>Share a public link to your own recreation. Get permission from everyone in the photo first.</p>}
      {!completed && <p>Mark this scene as recreated to suggest a camera spot.</p>}
    </div>
    <form className="spot-form" action={github + '/issues/new'} method="get" target="_blank" rel="noreferrer">
      <input type="hidden" name="template" value="spot.yml" />
      <input type="hidden" name="title" value={`[${type}] ${scene.film} (${scene.year})`} />
      <input type="hidden" name="guide" value={scene.id} />
      <input type="hidden" name="contribution" value={type} />
      {completed && <label className="spot-option">
        <input type="checkbox" checked={spot} onChange={e => setCorrection(e.target.checked)} />
        Suggest a better camera spot
      </label>}
      {spot && <>
        <SpotPicker scene={scene} />
        <label>Landmark and direction
          <input name="landmark" required maxLength={200} placeholder="Where to stand and which way to face" />
        </label>
      </>}
      <label key={type}>{spot ? 'Public source for this spot' : 'Public recreation link'}
        <input name="source" required type="url" maxLength={600} pattern="https://.+" placeholder="https://" />
      </label>
      <p>GitHub opens a draft for you to review. Submitted issues are public. Leave out personal details and private addresses.</p>
      <button className="action" type="submit">Review on GitHub <ArrowUpRight /></button>
    </form>
  </>
}
