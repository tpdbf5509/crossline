import test from 'node:test'
import assert from 'node:assert/strict'
import { Practice } from '../../apps/web/src/practice.ts'
import {
  follow,
  turn,
  wrap,
  blendPose,
  tickMs,
  advanceClock,
  sensitivity,
} from '../../apps/web/src/motion.ts'
import { maps, Key, idle, gear } from '../../packages/game-config/index.ts'
import { pack } from '../../packages/protocol/index.ts'
import { Arena, ready, spawn } from '../../packages/simulation/index.ts'
import { cyclePose, poseWeapon, weaponView } from '../../apps/web/src/weaponView.ts'
import { Group } from 'three'
await ready
test('equal mouse counts apply equal angles, independent of event grouping', () => {
  const a = { yaw: 0, pitch: 0 },
    b = { ...a }
  turn(a, 1000, 1000, 0.5, false)
  for (let i = 0; i < 100; i++) turn(b, 10, 10, 0.5, false)
  const expected = (-35 * Math.PI) / 180
  for (const n of [a.yaw, a.pitch, b.yaw, b.pitch]) assert(Math.abs(n - expected) < 1e-10)
  assert.equal(sensitivity(undefined, 45), 0.5)
  assert.equal(sensitivity(0.245, 42), 0.245)
  assert.equal(sensitivity(undefined, 66), 2.434)
})
test('free look survives steering and dismount on all ten rides', () => {
  for (let ride = 1; ride <= 10; ride++) {
    const p = spawn(1, 0),
      look = { yaw: 0, pitch: 0 }
    const car = { ...p, ride, yaw: 3.13 }
    follow(look, p, car)
    turn(look, 300, 100, 0.5, true)
    const offset = wrap(look.yaw - car.yaw),
      pitch = look.pitch
    const turned = { ...car, yaw: -3.13 }
    follow(look, car, turned)
    assert(Math.abs(wrap(look.yaw - turned.yaw) - offset) < 1e-10)
    assert.equal(look.pitch, pitch)
    const old = { ...look }
    follow(look, turned, p)
    assert.deepEqual(look, old)
  }
})
test('bounded catch-up and pose interpolation never drag across discontinuities', () => {
  const ticks: number[] = []
  const at = advanceClock(100, 139, (t) => ticks.push(t))
  assert.deepEqual(ticks, [100, 100 + tickMs, 100 + 2 * tickMs])
  advanceClock(at, 5100, (t) => ticks.push(t))
  assert.equal(ticks.length, 4)
  const a = spawn(1, 0),
    b = { ...a, x: 0.1 }
  assert.equal(blendPose(a, b, 0.5).x, 0.05)
  for (const c of [
    { ...b, ride: 1 },
    { ...b, hp: 0 },
    { ...b, x: 15 },
  ])
    assert.equal(blendPose(a, c, 0.5), c)
})
test('practice moves once per tick, preserves exact poses and bounds horizontal displacement', () => {
  const sim = new Practice()
  try {
    sim.send(JSON.stringify({ type: 'join', action: 'practice', name: 'QA', skin: 0, weapon: 0, weather: 0 }))
    let seq = 0,
      prev = sim.localPose()!,
      max = 0
    for (let j = 0; j < 640; j++) {
      const keys = (j % 128 < 64 ? Key.D : Key.A) | Key.Run
      sim.send(pack({ ...idle(), keys, seq: ++seq }))
      const p = sim.localPose()!
      max = Math.max(max, Math.hypot(p.x - prev.x, p.z - prev.z))
      assert(Math.abs(Math.abs(p.x - prev.x) - 7 / 64) < 0.0001)
      if (j === 63) assert(Math.abs(p.x - 7) < 0.005)
      prev = p
    }
    assert(Math.abs(prev.x) < 0.005)
    console.log('practice 640 ticks, peak horizontal step', max)
    prev.x = 500
    assert.notEqual(sim.localPose()?.x, 500)
  } finally {
    sim.close()
  }
})
for (const index of [2, 3])
  test(gear[index].id + ' action follows accepted shot and returns to idle before next shot', () => {
    const model = weaponView(index),
      arms = new Group()
    arms.add(model.root)
    const sim = new Practice()
    try {
      sim.send(
        JSON.stringify({ type: 'join', action: 'practice', name: 'QA', skin: 0, weapon: index, weather: 0 }),
      )
      const g = gear[index]
      let peak = 0
      for (let t = 0; t <= g.delay; t++) {
        sim.send(pack({ ...idle(), seq: t + 1, keys: Key.Fire, weapon: index }))
        const p = sim.localPose()!
        assert.equal(p.ammo, g.mag - (t < g.delay ? 1 : 2))
        const cycle = cyclePose(index, p.delay)
        poseWeapon(arms, model, 1 - cycle.tilt, 0, 0, 0, cycle)
        peak = Math.max(peak, model.action!.position.x)
        if (t === g.delay - 1) assert.deepEqual(cycle, { slide: 0, tilt: 0, roll: 0 })
      }
      assert(peak > 0.15)
      assert.equal(model.action!.name, index === 2 ? 'bolt' : 'pump')
    } finally {
      sim.close()
    }
  })

test('flat ground gives steady motion across every arena', () => {
  for (const [i, name] of maps.entries()) {
    const arena = new Arena(i),
      p = spawn(1, 0)
    let stalls = 0
    try {
      for (let j = 0; j < 640; j++) {
        const x = p.x
        arena.move(p, { ...idle(), keys: Key.Run | (j % 128 < 64 ? Key.D : Key.A) })
        if (Math.abs(p.x - x) < 7 / 128) stalls++
      }
      console.log(name, { stalls, drift: p.x })
      assert.equal(stalls, 0)
      assert(Math.abs(p.x) < 0.005)
    } finally {
      arena.free()
    }
  }
})

test('private practice resolves the same sniper headshot and close shotgun volley as multiplayer', async () => {
  for (const weapon of [2, 3]) {
    const sim = new Practice()
    try {
      const hits: { head: boolean; amount: number; hp: number }[] = []
      sim.onmessage = ({ data }) => {
        if (typeof data !== 'string') return
        const event = JSON.parse(data)
        if (event.type === 'hit') hits.push(event)
      }
      sim.send(JSON.stringify({ type: 'join', action: 'practice', name: 'QA', skin: 0, weapon, weather: 0 }))
      let seq = 0
      if (weapon === 3) {
        while (seq < 64) sim.send(pack({ ...idle(), seq: ++seq, keys: Key.W | Key.Run, weapon }))
      }
      sim.send(
        pack({ ...idle(), seq: ++seq, keys: Key.Ads | Key.Fire, weapon, pitch: weapon === 3 ? -0.16 : 0 }),
      )
      await Promise.resolve()
      assert.equal(hits.length, 1)
      assert.equal(hits[0].head, weapon === 2)
      assert.equal(hits[0].amount, weapon === 2 ? 100 : 117)
      assert.equal(hits[0].hp, 0)
      assert.equal(sim.localPose()!.kills, 1)
    } finally {
      sim.close()
    }
  }
})
