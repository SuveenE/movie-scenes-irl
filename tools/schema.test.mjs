import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sceneSchema } from '../src/catalog/schema.ts'

const sample = JSON.parse(readFileSync('data/guides/tears-of-steel.json', 'utf8'))

test('a lead can omit a frame, but an incomplete frame cannot ship', () => {
  const lead = { ...sample, frame: undefined }
  assert.ok(sceneSchema.safeParse(lead).success)
  for (const frame of [{}, { ...sample.frame, license: '' }, { ...sample.frame, file: '../still.webp' }]) {
    assert.ok(!sceneSchema.safeParse({ ...sample, frame }).success)
  }
})

test('rejects invalid points, unsafe links and unrecognized fields', () => {
  for (const change of [{ lat: 91 }, { lon: -181 }, { source: 'javascript:void(0)' }, { approved: true }]) {
    assert.ok(!sceneSchema.safeParse({ ...sample, ...change }).success)
  }
})
