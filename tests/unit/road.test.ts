import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Room } from '../../apps/game-server/src/room.ts'
import { LocalMotion, Playback, CameraMotion, tickMs } from '../../apps/web/src/motion.ts'
import { chassis, vehicle } from '../../apps/web/src/vehicles.ts'
import { Arena, ready, spawn } from '../../packages/simulation/index.ts'
import { defaults, hulls, Key as K, idle, maps, fleet, handling } from '../../packages/game-config/index.ts'
await ready
const sink = () => ({ readyState: 1, bufferedAmount: 0, send() {}, close() {} })
function practice() {
  const r = new Room('qa', { ...defaults, private: true, practice: true })
  const s = r.join(sink(), 'test', 0, 0)
  const p = r.players.get(s.id)!
  function step(keys: number, n = 1) {
    for (let i = 0; i < n; i++) {
      assert(r.accept(s, { ...idle(), keys, seq: s.seq + 1 }))
      r.step(performance.now())
    }
  }
  return { r, s, p, step }
}
test('parked chair blocks movement, leaves a free space at exit and resyncs on rejoin', () => {
  const { r, s, p, step } = practice()
  try {
    p.z = 23
    step(K.D, 54)
    assert(p.x > 1.2 && p.x < 1.26)
    step(K.Use)
    assert.equal(p.ride, 2)
    step(K.W, 36)
    assert(p.z < 21)
    const z = p.z
    step(K.Use)
    const car = r.cars[1]
    assert.equal(p.ride, 0)
    assert.equal(car.driver, 0)
    assert(Math.abs(p.x - car.x) > 0.8)
    assert(Math.abs(car.z - z) < 0.001)
    assert(r.arena.clearStanding(p))
    assert(!r.arena.clearStanding(car))
    const mirror = new Arena()
    try {
      mirror.parking(r.cars)
      assert(!mirror.clearStanding(car))
      assert(mirror.clearStanding(p))
    } finally {
      mirror.free()
    }
    step(K.A, 35)
    assert(p.x > car.x + 0.72)
    step(K.Use)
    assert.equal(p.ride, 2)
    r.leave(s, 0, true)
    assert(!car.driver && !r.arena.clearStanding(car))
  } finally {
    r.free()
  }
})
test('exit tries the opposite side and refuses an obstructed or airborne exit', () => {
  const { r, p } = practice()
  try {
    const car = r.cars[1]
    Object.assign(p, { x: car.x, z: car.z })
    r.interact(p)
    assert.equal(p.ride, 2)
    p.x = 20.99
    p.z = 23
    r.interact(p)
    assert(!p.ride && p.x < car.x && r.arena.clearStanding(p))
    r.interact(p)
    assert.equal(p.ride, 2)
    p.ground = 0
    r.interact(p)
    assert.equal(p.ride, 2)
    p.ground = 1
    const blockers = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => ({ x, z }))).filter((a) => a.x || a.z)
    blockers.forEach(({ x, z }, i) => r.players.set(i + 2, { ...spawn(i + 2, 1), x: p.x + x, z: p.z + z }))
    r.interact(p)
    assert.equal(p.ride, 2)
    assert.equal(car.driver, p.id)
  } finally {
    r.free()
  }
})
test('cannot enter through a thin divider or drive through a parked vehicle', () => {
  const arena = new Arena()
  try {
    const car = { ...fleet(true, 'tdm')[1], x: 15.78, z: 4 }
    arena.parking([car])
    const p = { ...spawn(1, 0), x: 14.15, z: 4 }
    assert(!arena.boarding(p, car))
    const other = { ...fleet(true, 'tdm')[0], x: 0, z: 20 }
    arena.parking([other])
    for (const [i, h] of hulls.entries()) {
      const driver = { ...spawn(1, 0), ride: i + 1, z: 26 }
      for (let n = 0; n < 240; n++) arena.move(driver, { ...idle(), keys: K.W })
      assert(
        driver.z >= 20 + h.length + hulls[0].length - 0.03 && driver.z < 23.1,
        'vehicle ' + driver.ride + ' z=' + driver.z,
      )
    }
  } finally {
    arena.free()
  }
})
test('high jumps cannot wrap the encoded coordinates across the outer wall, clear walls permit sliding', () => {
  for (const [i] of maps.entries()) {
    const arena = new Arena(i)
    try {
      for (const sign of [-1, 1]) {
        const p = { ...spawn(1, 0), x: 20 * sign, y: 8, vx: 35 * sign }
        for (let t = 0; t < 80; t++) arena.move(p, idle())
        assert(Math.abs(p.x) < 21.5)
        const q = { ...spawn(1, 0), x: -18, z: 29 * sign }
        for (let t = 0; t < 340; t++) arena.move(q, { ...idle(), keys: (sign > 0 ? K.S : K.W) | K.D | K.Run })
        assert(Math.abs(q.x - (-18 + (340 * 7) / 64 / Math.SQRT2)) < 0.025)
      }
    } finally {
      arena.free()
    }
  }
})
test('vehicle impacts use one cooldown per pair even for two approaching drivers', () => {
  const { r, p } = practice()
  try {
    const q = r.players.get(2)!
    Object.assign(p, { x: 0, z: 23, ride: 1, travel: 10 })
    Object.assign(q, { x: 0, z: 21, ride: 8, travel: 10 })
    const hp = q.hp
    r.impact(p)
    assert(q.hp < hp)
    const hit = q.hp
    const other = p.hp
    p.travel = 10
    r.impact(p)
    r.impact(q)
    assert.equal(q.hp, hit)
    assert.equal(p.hp, other)
    r.state.tick += 64
    r.impact(p)
    assert(q.hp < hit)
  } finally {
    r.free()
  }
})
test('the ten vehicle models preserve geometry bounds after static batching', () => {
  const material = new T.MeshStandardMaterial({ vertexColors: true })
  let count = 0
  try {
    for (let i = 1; i <= 10; i++) {
      const src = vehicle(i),
        result = chassis(i, material)
      src.traverse((obj) => {
        if (obj instanceof T.Mesh) count++
      })
      const a = new T.Box3().setFromObject(src, true),
        b = new T.Box3().setFromObject(result, true)
      assert(a.min.distanceTo(b.min) < 0.0001 && a.max.distanceTo(b.max) < 0.0001)
      assert.equal(result.geometry.groups.length, 0)
      assert.equal(result.geometry.attributes.position.count, result.geometry.attributes.color.count)
      result.geometry.dispose()
    }
    console.log('Vehicle meshes before and after', count, 10)
    assert(count > 200)
  } finally {
    material.dispose()
  }
})
test('camera retracts near walls, relaxes on clearance and handles one landing per fall', () => {
  const a = new Arena(),
    camera = new CameraMotion(),
    p = spawn(1, 0)
  try {
    const reach = a.cameraDistance({ x: 0, y: 1.6, z: 29 }, { x: 0, y: 0, z: 1 }, 4.46)
    assert(reach > 0.24 && reach < 0.33)
    p.ride = 2
    p.travel = handling[1].top
    camera.sample(p, 0.05, 100)
    assert.equal(camera.sample(p, 0.05, 100, reach).distance, reach)
    const away = camera.sample(p, 0.05, 100)
    assert(away.distance > reach && away.distance < 4.46 && away.rush > 0)
    p.ride = 0
    p.ground = 0
    p.vy = -8
    camera.sample(p, 0.05, 100)
    p.ground = 1
    const impact = camera.sample(p, 0.05, 100)
    assert(impact.landed > 0 && impact.dip > 0)
    assert.equal(camera.sample(p, 0.05, 100).landed, 0)
    assert.equal(camera.sample(p, 0.05, 0).dip, 0)
    for (let t = 0; t < 8; t++) camera.sample(p, 0.05, 100)
    assert.equal(camera.sample(p, 0.05, 100).dip, 0)
  } finally {
    a.free()
  }
})
test('packet bursts do not rewind the remote clock or skip several steps per render', () => {
  const clock = new Playback()
  let latest = 100,
    received = 0,
    tick = clock.sample(0, latest, 0)
  for (let i = 1; i <= 75; i++) {
    if (i % 8 === 0) {
      latest += 4
      received = (i * tickMs) / 2
    }
    const next = clock.sample((i * tickMs) / 2, latest, received)
    assert(next >= tick && next <= latest && next - tick <= 0.561)
    tick = next
  }
  assert.equal(clock.sample(2000, 240, 2000), 235)
})
test('holding inputs across a render stall no longer discards the full accumulated offset', () => {
  const motion = new LocalMotion(),
    p = spawn(1, 0)
  for (let i = 0; i < 12; i++) {
    const next = { ...p, x: p.x + 0.07 }
    const before = motion.sample(p, 0, 0)
    motion.correct(p, next)
    assert(Math.abs(motion.sample(next, 0, 0).x - before.x) < 0.0001)
    Object.assign(p, next)
  }
  for (let i = 0; i < 96; i++) motion.sample(p, 0, 1 / 64)
  assert(Math.abs(motion.offset.x) < 0.001)
  motion.correct(p, { ...p, x: p.x + 8 })
  assert.equal(motion.offset.x, 0)
})
test('all practice maps fit five targets and the full parked fleet without overlap', () => {
  for (const [map, name] of maps.entries()) {
    const r = new Room('qa', { ...defaults, private: true, practice: true, map })
    try {
      r.join(sink(), 'test', 0, 0)
      assert.equal(r.players.size, 6)
      assert.equal(r.cars.length, 10)
      for (const p of r.players.values()) assert(r.arena.clearStanding(p), name + ' ' + p.id)
      for (const car of r.cars) {
        const p = { ...spawn(1, 0), x: car.x, z: car.z }
        assert(r.arena.boarding(p, car), name + ' ' + car.type)
      }
    } finally {
      r.free()
    }
  }
})
test('all ten riders share one world without leaving the map or duplicating ownership', () => {
  const r = new Room('qa', { ...defaults, private: true, practice: false, mode: 'brawl' })
  try {
    r.cars = fleet(true, 'tdm')
    r.arena.parking(r.cars)
    const seats = r.cars.map((car, i) => r.join(sink(), 'r' + i, 0, 0))
    for (const s of seats) {
      const car = r.cars[s.id - 1]
      Object.assign(r.players.get(s.id)!, { x: car.x, z: car.z, yaw: car.yaw })
    }
    for (const s of seats) {
      const p = r.players.get(s.id)!
      r.interact(p)
      assert.equal(p.ride, s.id)
    }
    for (let t = 1; t <= 640; t++) {
      for (const s of seats) {
        const k = K.W | (t % 120 > 50 ? (s.id % 2 ? K.D : K.A) : 0)
        assert(r.accept(s, { ...idle(), keys: k, seq: t }))
      }
      r.step(t * tickMs)
      for (const p of r.players.values()) {
        assert(Number.isFinite(p.y) && Math.abs(p.x) <= 21.5 && Math.abs(p.z) <= 29.5)
        assert.equal(p.ride, p.id)
        assert(Math.abs(p.travel) <= handling[p.ride - 1].top)
      }
    }
    assert.equal(new Set(r.cars.map((c) => c.driver)).size, 10)
  } finally {
    r.free()
  }
})
