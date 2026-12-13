import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {
  aiming,
  aimFov,
  apertureHeight,
  hipFov,
  poseWeapon,
  weaponView,
} from '../../apps/web/src/weaponView.ts'
import { gear, Key } from '../../packages/game-config/index.ts'
import { spawn } from '../../packages/simulation/index.ts'

test('aiming needs a live, unencumbered first-person player', () => {
  const p = spawn(1, 0)
  assert.equal(aiming(p, false), false)
  p.flags = Key.Ads
  assert.equal(aiming(p, false), true)
  assert.equal(aiming(p, true), false)
  for (const state of [{ ride: 2 }, { reload: 100 }, { hp: 0 }, { stance: 3 }])
    assert.equal(aiming({ ...p, ...state }, false), false)
})

test('camera magnifies the scene with distinct standard and precision views', () => {
  const height = (fov: number) =>
    new T.PerspectiveCamera(fov, 16 / 9, 0.035, 164).projectionMatrix.elements[5]
  const scale = (index: number) => height(aimFov(index)) / height(hipFov)
  assert(scale(0) > 1.5 && scale(0) < 1.6)
  assert(scale(2) > 4.99 && scale(2) < 5.01)
})

test('first-person models leave the projected target clear, including at peak recoil', () => {
  for (const [index, item] of gear.entries()) {
    const arms = new T.Group(),
      model = weaponView(index)
    arms.add(model.root)
    assert.equal(model.scoped, ![4, 8, 9].includes(index))
    const camera = new T.PerspectiveCamera(aimFov(index), 16 / 9, 0.035, 164)
    const ray = new T.Raycaster()
    for (const recoil of [0, 1]) {
      poseWeapon(arms, model, 1, 0.022, recoil, 0)
      arms.updateMatrixWorld(true)
      function hits(x: number, y: number) {
        ray.setFromCamera(new T.Vector2(x / camera.aspect, y), camera)
        return ray.intersectObject(arms, true).length
      }
      assert.equal(hits(0, 0), 0, item.id + ' center')
      if (!model.scoped) continue
      const r = apertureHeight(index) / 100
      for (let j = 0; j < 24; j++) {
        const angle = (Math.PI * j) / 12
        const x = r * Math.cos(angle),
          y = r * Math.sin(angle)
        assert.equal(hits(0.94 * x, 0.94 * y), 0, item.id + ' opening ' + j)
        assert(hits(1.16 * x, 1.16 * y) > 0, item.id + ' rim ' + j)
      }
    }
  }
})
