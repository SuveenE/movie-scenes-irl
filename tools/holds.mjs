import { z } from 'zod'

const holdsSchema = z.record(z.string(), z.array(z.enum(['film', 'location'])).min(1))
const key = image => new URL(image.url).href.split('#')[0]

export function applyHolds(scenes, input) {
  const holds = holdsSchema.parse(input)
  const byId = new Map(scenes.map(scene => [scene.id, scene]))
  const blocked = new Set()
  for (const [id, parts] of Object.entries(holds)) {
    const scene = byId.get(id)
    if (!scene) throw new Error('Unknown scene in data-holds.json: ' + id)
    for (const part of parts) {
      const local = part === 'film' ? scene.frame : scene.photo
      if (local) throw new Error(`${id}: remove ${local.file} from public/ and its catalog entry before rebuilding`)
      const remote = part === 'film' ? scene.still : scene.placeView
      if (remote) blocked.add(key(remote))
    }
  }
  return scenes.map(scene => {
    const withheld = new Set(holds[scene.id])
    if (scene.still && blocked.has(key(scene.still))) withheld.add('film')
    if (scene.placeView && blocked.has(key(scene.placeView))) withheld.add('location')
    if (!withheld.size) return scene

    const copy = { ...scene, withheld: [...withheld] }
    delete copy.angle
    delete copy.framing
    if (withheld.has('film')) {
      delete copy.still
      delete copy.shot
      delete copy.recreation
    }
    if (withheld.has('location')) delete copy.placeView
    return copy
  })
}
