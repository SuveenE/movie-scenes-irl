import { z } from 'zod'

const text = z.string().trim().min(1)
const url = z.url({ protocol: /^https$/ })
const ease = z.number().int().min(1).max(5)
const angle = z.enum(['aligned', 'similar', 'different', 'context'])
const unit = z.number().min(0).max(1)
const frame = z.strictObject({
  file: z.string().regex(/^[a-z0-9-]+\.webp$/),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  alt: text,
  source: url,
  credit: text,
  license: url,
  edition: text,
  time: z.string().regex(/^\d\d:[0-5]\d:[0-5]\d$/).optional(),
  anchors: z.array(z.strictObject({
    x: unit, y: unit, label: text, instruction: text,
  })).min(2),
})

export const sceneSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  film: text,
  year: z.number().int().min(1888).max(2100),
  place: text,
  city: text,
  country: text,
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  cameraSpot: z.strictObject({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    heading: z.number().min(0).lt(360).optional(),
    verifiedOn: z.iso.date(),
    source: url,
    note: text,
  }).optional(),
  scene: text,
  description: text,
  analysis: text.optional(),
  credits: z.strictObject({
    cinematography: z.array(text).min(1),
    production: z.array(text).min(1),
    sources: z.array(url).min(1),
  }).optional(),
  source: url,
  reference: url.optional(),
  shot: url.optional(),
  cue: z.strictObject({
    time: z.string().regex(/^\d\d:[0-5]\d(:[0-5]\d)?$/),
    source: url,
    note: text.optional(),
  }).optional(),
  filesOnly: z.boolean().optional(),
  imdb: z.string().regex(/^tt\d+$/).optional(),
  metatake: text.optional(),
  ease: ease.optional(),
  angle: angle.optional(),
  recreation: z.strictObject({
    title: text,
    source: url,
    clip: url.optional(),
    offset: z.string().regex(/^\d+:[0-5]\d$/).optional(),
    rules: url.optional(),
  }).refine(r => Boolean(r.clip) === Boolean(r.offset), 'Provide both a clip and its offset').optional(),
  hint: text.optional(),
  handoff: z.array(z.strictObject({ role: text.max(48), instruction: text.max(220) })).min(2).max(10).optional(),
  caution: text.optional(),
  frame: frame.optional(),
})

export const photoSchema = z.strictObject({
  file: z.string().regex(/^[a-z0-9-]+\.webp$/),
  alt: text, credit: text, source: url, license: text,
  licenseUrl: z.string().regex(/^https:\/\/creativecommons\.org\/(licenses\/by(-sa)?\/[234]\.[05]\/(\w{2}\/)?|publicdomain\/(mark|zero)\/1\.0\/)$/),
  area: z.boolean().optional(),
  note: text.optional(),
})

const remoteImage = z.strictObject({
  url, source: url, credit: text, alt: text, note: text.optional(),
})
const panel = {
  screenRatio: z.number().min(1).max(3).optional(),
  screenPosition: z.enum(['top', 'bottom']).optional(),
}
const remotePhoto = remoteImage.extend({
  ...panel,
  license: text.optional(),
  licenseUrl: url.optional(),
}).refine(photo => Boolean(photo.license) === Boolean(photo.licenseUrl), {
  message: 'Provide both a license name and a link to its terms',
})
const imageManifest = z.record(sceneSchema.shape.id, remotePhoto)

const filmImage = remoteImage.extend({
  kind: z.enum(['frame', 'still']),
  linkedPreview: z.literal(true).optional(),
  otherPanel: z.union([
    z.enum(['film', 'location']),
    z.strictObject({ source: url, credit: text, license: text, licenseUrl: url }),
  ]).optional(),
  ...panel,
}).refine(image => !image.screenPosition || image.screenRatio !== undefined, {
  message: 'Include a screen ratio when selecting a frame',
})
const filmManifest = z.record(sceneSchema.shape.id, filmImage)

export type RemoteImage = z.infer<typeof remoteImage>
export const catalogEntrySchema = sceneSchema.extend({
  still: filmImage.optional(),
  placeView: remotePhoto.optional(),
})
export const angleReviews = z.record(sceneSchema.shape.id, angle)
export const easeRatings = z.record(sceneSchema.shape.id, ease)
export const setupNotes = z.record(sceneSchema.shape.id, text.max(180))
export type Scene = z.infer<typeof catalogEntrySchema> & {
  setup?: string
  photo?: z.infer<typeof photoSchema>
  withheld?: ('film' | 'location')[]
  sourceOnly?: Partial<Record<'film' | 'location', { source: string; credit: string; reason: string }>>
}

export type Listing = Pick<Scene, 'id' | 'film' | 'year' | 'imdb' | 'city' | 'country' | 'place' | 'lat' | 'lon'
  | 'ease' | 'angle' | 'scene' | 'recreation' | 'filesOnly' | 'withheld'> & {
  quick?: boolean
  hasFrame?: boolean
  thumbnail?: string
  page?: number
}

export function isPanelPair({ still, placeView }: Scene) {
  return !!(still?.screenPosition && placeView?.screenPosition && !still.linkedPreview
    && still.kind === 'frame' && placeView.url === still.url
    && placeView.screenPosition !== still.screenPosition
    && still.screenRatio && still.screenRatio === placeView.screenRatio)
}

export function withRemoteImages(catalog: Scene[], stills: unknown, views: unknown): Scene[] {
  const byId = new Map(catalog.map(scene => [scene.id, { ...scene }]))
  const used = new Map<string, string>()
  for (const [id, still] of Object.entries(filmManifest.parse(stills))) {
    const scene = byId.get(id)
    if (!scene) throw new Error(`Unknown scene for still ${id}`)
    if (scene.still) throw new Error(`Duplicate still record for ${id}`)
    scene.still = still
  }
  for (const [id, view] of Object.entries(imageManifest.parse(views))) {
    const scene = byId.get(id)
    if (!scene) throw new Error(`Unknown scene for place view ${id}`)
    if (scene.placeView) throw new Error(`Duplicate location view for ${id}`)
    scene.placeView = view
  }
  for (const scene of byId.values()) {
    const {id, frame, still, photo, placeView} = scene
    if ((!frame && !still) || (!photo && !placeView)) delete scene.angle
    if (photo && placeView) throw new Error(`${id} already has a local photo`)
    const paired = isPanelPair(scene)
    if ((placeView?.screenPosition || placeView?.screenRatio) && !paired) {
      throw new Error(`${id} needs opposite halves of the same comparison with matching ratios`)
    }
    if (!still) continue
    if (frame) throw new Error(`${id} already has a local frame`)
    const address = new URL(still.url)
    address.hash = ''
    if (placeView && !paired && new URL(placeView.url).href.split('#')[0] === address.href) {
      throw new Error(`${id} needs a separate location photo`)
    }
    const previous = used.get(address.href)
    if (previous) throw new Error(`Duplicate still URL for ${previous} and ${id}`)
    used.set(address.href, id)
  }
  return [...byId.values()]
}
