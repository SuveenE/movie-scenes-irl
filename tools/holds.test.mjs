import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyHolds } from './holds.mjs'

const still = { url: 'https://example.com/film.webp' }
const placeView = { url: 'https://example.com/place.jpg' }
const scene = { id: 'one', angle: 'aligned', framing: { film: {}, location: {} }, still, placeView, shot: 'https://example.com/comparison' }

test('a hold removes the film file and comparison link from the export without changing input', () => {
  const held = applyHolds([scene], { one: ['film'] })
  assert.deepEqual(held, [{ id: 'one', placeView, withheld: ['film'] }])
  assert.equal(scene.still, still)
  assert.deepEqual(applyHolds([scene], {}), [scene])
})

test('holding both images also removes other uses of the same location file', () => {
  const other = { id: 'two', placeView: { url: placeView.url + '#other' } }
  const held = applyHolds([scene, other], { one: ['location', 'film'] })
  assert.deepEqual(held, [
    { id: 'one', withheld: ['location', 'film'] },
    { id: 'two', withheld: ['location'] },
  ])
  assert.equal(applyHolds([scene], { one: ['location'] })[0].still, still)
})

test('invalid holds and public files left accessible stop the build', () => {
  for (const invalid of [{ one: [] }, { typo: ['film'] }, { one: ['still'] }]) {
    assert.throws(() => applyHolds([scene], invalid))
  }
  const local = { id: 'local', frame: { file: 'frame.webp' }, photo: { file: 'photo.webp' } }
  for (const part of ['film', 'location']) {
    assert.throws(() => applyHolds([local], { local: [part] }), /remove/)
  }
})

test('either hold removes both panels of a shared comparison', () => {
  for (const part of ['film', 'location']) {
    const [held] = applyHolds([{ ...scene, placeView: { ...placeView, url: still.url } }], { one: [part] })
    assert.deepEqual(new Set(held.withheld), new Set(['film', 'location']))
    assert.equal(held.still, undefined)
    assert.equal(held.placeView, undefined)
    assert.equal(held.shot, undefined)
  }
})
