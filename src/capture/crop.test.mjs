import assert from 'node:assert/strict'
import test from 'node:test'
import { centerCrop } from './crop.ts'

test('wide movie frame trims the top and bottom of a 1080p camera feed', () => {
  assert.deepEqual(centerCrop(1920, 1080, 2.4), { x: 0, y: 140, width: 1920, height: 800 })
})

test('portrait photos preserve the middle of the field of view', () => {
  assert.deepEqual(centerCrop(900, 1600, 1.5), { x: 0, y: 500, width: 900, height: 600 })
})

test('narrow reference removes equal amounts from the left and right', () => {
  assert.deepEqual(centerCrop(1920, 1080, 4 / 3), { x: 240, y: 0, width: 1440, height: 1080 })
})

test('a camera with no readable frame cannot produce an export', () => {
  assert.throws(() => centerCrop(0, 0, 1))
  assert.throws(() => centerCrop(100, 200, NaN))
})
