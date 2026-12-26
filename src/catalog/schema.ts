import { z } from 'zod'

const text = z.string().trim().min(1)
const url = z.url({ protocol: /^https$/ })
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
  scene: text,
  description: text,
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
  hint: text.optional(),
  caution: text.optional(),
  frame: frame.optional(),
})

export const photoSchema = z.strictObject({
  file: z.string().regex(/^[a-z0-9-]+\.webp$/),
  alt: text, credit: text, source: url, license: text,
  licenseUrl: z.string().regex(/^https:\/\/creativecommons\.org\/(licenses\/by(-sa)?\/[234]\.[05]\/(\w{2}\/)?|publicdomain\/(mark|zero)\/1\.0\/)$/),
  area: z.boolean().optional(),
})

export type Scene = z.infer<typeof sceneSchema> & { photo?: z.infer<typeof photoSchema> }
