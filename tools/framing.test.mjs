import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setupNotes } from '../src/catalog/schema.ts'
import { framingSteps, panelLayout } from '../src/guide/framing.ts'

test('setup notes require nonblank text of at most 180 characters per scene', () => {
  assert.ok(setupNotes.safeParse({ rome: 'a'.repeat(180) }).success)
  for (const setup of [' ', 'a'.repeat(181), { setup: 'Center the bridge.' }]) {
    assert.equal(setupNotes.safeParse({ rome: setup }).success, false)
  }
})

test('numbered directions preserve the author’s order, restrictions and punctuation', () => {
  const hint = 'From the path, face the river. Leave 1.5 metres on the left. Tilt down.'
  assert.deepEqual(framingSteps({ hint }), ['From the path, face the river.', 'Leave 1.5 metres on the left.', 'Tilt down.'])
  const single = { hint: 'Use the upper edge as a guide.' }
  assert.match(framingSteps({ ...single, filesOnly: true })[0], /permitted/)
  assert.match(framingSteps({ ...single, angle: 'context' })[0], /film frame/)
  assert.equal(framingSteps(single)[1], single.hint)
  const setup = 'Center the railing post.'
  assert.deepEqual(framingSteps({ ...single, setup }), [setup, single.hint])
  assert.deepEqual(framingSteps({ hint: 'Stay on the path. Look up.', setup }),
    [setup, 'Stay on the path.', 'Look up.'])
})

test('the two columns follow image proportions without letting a panorama crowd out a portrait', () => {
  assert.deepEqual(panelLayout(500/384, 500/336), [500/384, 500/336])
  for (const [a, b] of [[.4,3], [2.39,.5], [1,1]]) {
    const [left, right] = panelLayout(a,b)
    assert.ok(Math.min(left, right) >= Math.max(left, right) * .74)
  }
})
