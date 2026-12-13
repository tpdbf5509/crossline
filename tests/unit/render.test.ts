import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { mascot } from '../../apps/web/src/models.ts'
import { RigCache } from '../../apps/web/src/rig.ts'
import { campus } from '../../apps/web/src/court.ts'
import { maps } from '../../packages/game-config/index.ts'
test('rig batching preserves bounds, reduces meshes and releases entries', () => {
  const a = mascot(),
    cache = new RigCache()
  const bounds = () => new T.Box3().setFromObject(a.root, true)
  const count = () => {
    let n = 0
    a.root.traverse((m) => {
      if (m instanceof T.Mesh) n++
    })
    return n
  }
  const before = bounds(),
    original = count()
  cache.apply(a, 'one')
  const after = bounds()
  assert(after.min.distanceTo(before.min) < 0.0001 && after.max.distanceTo(before.max) < 0.0001)
  assert(count() <= 7 && original > 80)
  cache.dispose()
  assert.equal(cache.cache.size, 0)
})
test('scene graph for five maps, destructibles and cleanup', () => {
  for (let i = 0; i < maps.length; i++) {
    const scene = new T.Scene(),
      map = campus(scene, i % 4, i)
    assert(map.breakable.size > 0)
    assert(scene.children.some((m) => m instanceof T.InstancedMesh))
    map.update(0.016, false)
    map.dispose()
  }
})
import { Highlights } from '../../apps/web/src/replay.ts'
import { spawn } from '../../packages/simulation/index.ts'
test('bounded best and comic clip selection does not mutate recorded frames', () => {
  const h = new Highlights()
  const frames = Array.from({ length: 101 }, (_, i) => ({
    tick: 2 * i,
    time: 150 - i,
    phase: 1,
    chaos: 0,
    red: 1,
    blue: 2,
    ack: 1,
    players: new Map([
      [1, spawn(1, 0)],
      [2, spawn(2, 1)],
    ]),
  }))
  h.record(frames, { tick: 200, from: 1, to: 2, kind: 'vehicle', streak: 3, weapon: 0 })
  assert.equal(h.best?.frames.length, 98)
  assert.equal(h.funny?.focus, 2)
  const before = frames.at(-1)?.players.get(2)?.hp
  let finished = false
  h.play(h.best!, () => {
    finished = true
  })
  assert.equal(h.sample(performance.now(), () => {})?.focus, 1)
  h.sample(performance.now() + 6000, () => {})
  assert(finished)
  assert.equal(frames.at(-1)?.players.get(2)?.hp, before)
})
