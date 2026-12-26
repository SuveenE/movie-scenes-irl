import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { globeLink, location } from '../atlas/discovery'
import { BookmarkButton } from '../atlas/Explore'
import type { Selection } from '../atlas/Explore'
import { Credit, Media, mediaLabel } from '../atlas/Media'

export function Guide(props: Selection) {
  const {scene} = props
  return <main className="directory">
    <div className="peek-top"><a href={globeLink(scene)}><ArrowLeft /> Show on globe</a><BookmarkButton {...props} /></div>
    <h1>{scene.film} <span className="year">{scene.year}</span></h1>
    <p>{location(scene)}</p>
    <Media scene={scene} />
    <div className="metadata"><span>{mediaLabel(scene)}</span><Credit scene={scene} /></div>
    <h2>{scene.scene}</h2>
    <p>{scene.description}</p>
    <p>{scene.hint}</p>
    <p>{scene.caution}</p>
    <a className="action" href={scene.source}>Location source <ArrowUpRight /></a>
  </main>
}
