import test from 'node:test'
import assert from 'node:assert/strict'
import type { WebSocket } from 'ws'
import { ready, spawn, Arena, dir, pelletDirection } from '../../packages/simulation/index.ts'
import { pack, unpack, decode, rows, snapshot, type Frame } from '../../packages/protocol/index.ts'
import {
  Key as K,
  HZ,
  HP,
  VERSION,
  defaults,
  idle,
  gear,
  blocks,
  GRACE,
} from '../../packages/game-config/index.ts'
import { Room } from '../../apps/game-server/src/room.ts'
await ready
const socket = () => ({ readyState: 1, send() {}, close() {} }) as unknown as WebSocket
function duo(weapon = 0) {
  const room = new Room('TEST', { ...defaults, private: false, practice: false })
  const a = room.join(socket(), 'one', 0, weapon),
    b = room.join(socket(), 'two', 0, 0)
  const p = room.players.get(a.id)!,
    q = room.players.get(b.id)!
  function tick(n: number, k = 0, pitch = 0) {
    for (let j = 0; j < n; j++) {
      room.accept(a, { ...idle(), keys: k, seq: a.seq + 1, weapon, pitch })
      room.step(0)
    }
  }
  return { room, p, q, a, b, tick }
}
test('binary inputs, versions, bounds, delta recovery and removal', () => {
  const i = { ...idle(), seq: 1, weapon: 9, keys: K.Fire, pitch: 0.4 }
  assert.deepEqual(unpack(pack(i)), i)
  const invalid = pack(i)
  invalid[0] = VERSION + 1
  assert.equal(unpack(invalid), null)
  assert.equal(unpack(invalid.slice(1)), null)
  const f = { tick: 2, blue: 0, red: 0, phase: 1, time: 999, chaos: 0 },
    a = spawn(1, 0),
    b = spawn(2, 1)
  const data = rows([a, b]),
    full = snapshot(f, 5, data),
    h = new Map<number, Frame>()
  assert.deepEqual(decode(full, h)?.players.get(1), a)
  a.hp--
  a.z = 2.124
  const delta = snapshot({ ...f, tick: 4 }, 6, rows([a]), [2, data])
  assert(delta.length < full.length / 2)
  assert.equal(decode(delta, new Map()), null)
  assert.deepEqual(decode(delta, h)?.players, new Map([[1, a]]))
  assert.equal(h.get(2)?.players.size, 2)
})
test('Rapier collision, sprint, slide, jump, posture and breakable glass', () => {
  const a = new Arena(),
    p = spawn(1, 0)
  function step(keys: number, n = 1) {
    for (let j = 0; j < n; j++) a.move(p, { ...idle(), keys })
  }
  step(K.Run | K.W, 64)
  assert(Math.abs(p.z - 17) < 0.1)
  step(K.Run | K.W | K.Crouch)
  assert(p.slide > 0)
  step(K.W | K.Crouch, 40)
  assert.equal(p.slide, 0)
  step(K.Jump, 10)
  assert(p.y > 0.6)
  step(K.Prone, 56)
  assert.equal(p.stance, 2)
  Object.assign(p, { x: 12, z: 4, y: 0.02, vy: 0 })
  step(K.D, 60)
  assert(p.x < 15)
  const id = blocks.findIndex((b) => b.kind === 'glass' && b.z === 4 && b.x === 15)
  a.break(id)
  step(K.D, 60)
  assert(p.x > 16)
  a.free()
})
test('authoritative fire cadence, torso TTK, respawn, reload and score', () => {
  const { room, p, q, tick } = duo()
  q.z = 14
  const aim = -0.057
  tick(160, K.Fire | K.Ads, aim)
  assert.equal(p.ammo, 14)
  assert.equal(q.hp, 4)
  tick(1, K.Fire | K.Ads, aim)
  assert.equal(q.hp, 0)
  assert.equal(room.state.blue, 1)
  assert.equal(p.kills, 1)
  assert.equal(q.deaths, 1)
  assert.equal(q.dead, 192)
  tick(1, K.Reload)
  assert(p.reload > 0)
  tick(128)
  assert.equal(p.ammo, 30)
  assert.equal(p.reserve, 103)
  tick(63)
  assert.equal(q.hp, HP)
  room.free()
})
for (const [index, w] of gear.entries())
  test(w.id + ' server hit and resource consumption', () => {
    const { room, p, q, tick } = duo(index)
    q.z = index >= 8 ? 22 : 19
    tick(1, K.Ads | K.Fire, -0.075)
    tick(35)
    assert(q.hp < HP)
    if (w.mag) assert.equal(p.ammo, w.mag - 1)
    if (index === 7) assert(room.puddles.length > 0)
    if (index === 9) assert(q.vz < 0)
    room.free()
  })
test('timeout, same seat, token rotation, expiry and last player cleanup', () => {
  for (const sec of [5, 30, 59, 61]) {
    const { room, p, a, b } = duo()
    const token = a.token
    room.leave(a, 0)
    assert.equal(a.until, GRACE)
    room.step(sec * 1000)
    if (sec < 60) {
      room.attach(a, socket())
      assert.notEqual(a.token, token)
      assert.equal(room.players.get(a.id), p)
    } else assert(!room.players.has(a.id))
    room.leave(b, 0, true)
    room.remove(a)
    assert.equal(room.step(62000), false)
    room.free()
  }
})
test('server refuses stale/future inputs and spectator actions', () => {
  const { room, a, q, tick } = duo()
  const spec = room.join(socket(), 'spectator', 0, 0, true)
  assert(!room.accept(a, { ...idle(), seq: 0 }))
  assert(!room.accept(a, { ...idle(), seq: 1, ack: 800 }))
  room.accept(spec, { ...idle(), seq: 1, keys: K.Fire })
  tick(10)
  assert.equal(q.hp, HP)
  assert(!room.players.has(spec.id))
  room.free()
})
test('all ten vehicles: distance check, exclusive ownership, drive, dismount and park', () => {
  const r = new Room('LOCAL', { ...defaults, private: true, practice: true })
  const s = r.join(socket(), 'one', 0, 0)
  const p = r.players.get(1)!
  assert.equal(r.cars.length, 10)
  p.x = 0
  p.z = 0
  r.interact(p)
  assert.equal(p.ride, 0)
  for (const car of r.cars) {
    Object.assign(p, { x: car.x, y: car.y, z: car.z, ground: 1, flags: 0 })
    r.interact(p)
    assert.equal(p.ride, car.type)
    assert.equal(car.driver, s.id)
    const before = p.z
    for (let i = 0; i < 23; i++) {
      r.accept(s, { ...idle(), keys: K.W, seq: s.seq + 1 })
      r.step(1)
    }
    assert(Math.abs(p.z - before) > 0.1)
    r.accept(s, { ...idle(), keys: K.Use, seq: s.seq + 1 })
    r.step(1)
    assert.equal(p.ride, 0)
    assert.equal(car.driver, 0)
    assert(Math.abs(car.z - p.z) < 0.1)
  }
  r.free()
})
for (const mode of ['dm', 'brawl', 'royale', 'device', 'control'] as const)
  test(mode + ' authoritative objective and win', () => {
    const room = new Room('mode', { ...defaults, mode, private: true, practice: false, limit: 1 })
    const a = room.join(socket(), 'a', 0, 0),
      b = room.join(socket(), 'b', 0, 0)
    const p = room.players.get(a.id)!,
      q = room.players.get(b.id)!
    room.start()
    if (mode === 'brawl') {
      room.state.time = (defaults.seconds - 45) * HZ + 1
      room.step(0)
      assert(room.state.chaos > 0)
    }
    if (mode === 'royale') {
      assert.equal(p.weapon, 9)
      p.x = -3
      p.z = 19
      room.interact(p)
      assert(p.weapon < 8)
      assert.equal(room.goals.data.items[0], -1)
    }
    if (mode === 'control') {
      p.z = 0
      for (let j = 0; j < 2 * HZ; j++) room.step(j)
      assert.equal(room.state.blue, 1)
    } else if (mode === 'device') {
      p.z = -12
      for (let j = 0; j < 2 * HZ; j++) {
        room.accept(a, { ...idle(), seq: j + 1, keys: K.Use })
        room.step(j)
      }
      assert(room.goals.data.installed)
      p.z = 3
      q.z = -12
      for (let j = 0; j < 2 * HZ; j++) {
        room.accept(b, { ...idle(), seq: j + 1, keys: K.Use })
        room.step(j)
      }
      assert.equal(room.state.red, 1)
    } else {
      room.damage(p, q, HP)
      room.step(0)
    }
    assert.equal(room.state.phase, 2)
    room.free()
  })
import { maps, layouts, fleet, controlPoints, itemSpots, station } from '../../packages/game-config/index.ts'
test('five distinct Rapier layouts: ground, objectives, items, parking and spawns clear', () => {
  assert.equal(new Set(layouts.map((map) => JSON.stringify(map))).size, 5)
  for (const [map, name] of maps.entries()) {
    const world = new Arena(map)
    const cars = [...fleet(false, 'tdm', map), ...fleet(false, 'brawl', map)]
    for (const [x, z] of [
      ...controlPoints,
      station,
      ...itemSpots,
      ...cars.map((c) => [c.x, c.z]),
      ...[0, -10, 10, -6, 6].flatMap((x) => [
        [x, 24],
        [x, -24],
      ]),
    ]) {
      const ray = world.ray({ x, y: 1.96, z }, { x: 0, y: -1, z: 0 }, 2)
      assert.equal(ray.block, 0, name + ' ' + x + ',' + z + ' ' + world.blocks[ray.block]?.kind)
    }
    world.free()
  }
})
test('door open close kick, changes in Rapier and lean near wall', () => {
  const { room, p, tick } = duo()
  Object.assign(p, { x: 18, z: 9, y: 0.02 })
  const hit = () => room.arena.ray({ x: 18, y: 1, z: 9 }, { x: 0, y: 0, z: -1 }, 1.5).block
  const door = hit()
  assert.equal(room.arena.blocks[door].kind, 'door')
  tick(1, K.Use)
  assert.equal(hit(), -1)
  tick(1)
  tick(1, K.Use)
  assert.equal(hit(), door)
  tick(1, K.Melee)
  assert.equal(hit(), -1)
  assert(room.arena.broken.has(door))
  tick(1, K.LeanR)
  assert(p.lean > 0.3)
  p.x = 21.1
  tick(2, K.LeanR)
  assert(p.lean < 0.12)
  room.free()
})
test('grabbing, releasing, throwable collision, spray and cleanup', () => {
  const { room, p, q, tick, a } = duo()
  q.z = 22.6
  tick(1, K.Grab)
  assert.equal(q.heldBy, p.id)
  tick(1, K.Throw)
  assert.equal(q.heldBy, 0)
  assert(q.vz < 0)
  Object.assign(q, { x: -2, y: 0.01, z: 19, vy: 0, vz: 0 })
  Object.assign(p, { x: -2, z: 23 })
  tick(1, K.Use)
  assert.equal(room.tools.carried(p)?.kind, 0)
  tick(1, K.Throw)
  tick(24)
  assert(q.hp < HP)
  Object.assign(p, { x: 4, z: 23 })
  Object.assign(q, { x: 4, z: 20, hp: HP, vz: 0 })
  tick(1, K.Use)
  assert.equal(room.tools.carried(p)?.kind, 3)
  tick(1, K.Fire)
  assert.equal(q.hp, HP - 4)
  room.leave(a, 0)
  assert(!room.tools.carried(p))
  room.free()
})
test('server material rules apply a reduced hit through glass, not a solid wall', () => {
  const { room, p, q, tick } = duo()
  Object.assign(p, { x: 13, y: 0, z: 4 })
  Object.assign(q, { x: 17, y: 0, z: 4 })
  const a = room.seats.get(p.id)!
  room.accept(a, { ...idle(), seq: 1, keys: K.Ads | K.Fire, yaw: -Math.PI / 2 })
  room.step(0)
  assert.equal(q.hp, HP - 3)
  tick(14)
  p.z = 12
  q.z = 12
  room.history.clear()
  room.accept(a, { ...idle(), seq: a.seq + 1, keys: K.Ads | K.Fire, yaw: -Math.PI / 2 })
  room.step(0)
  assert.equal(q.hp, HP - 3)
  room.free()
})

test('100 HP, one direct sniper headshot, body survives, respawn restores full health', () => {
  for (const head of [false, true]) {
    const { room, p, q, tick } = duo(2)
    try {
      assert.equal(q.hp, 100)
      q.z = 14
      tick(1, K.Fire | K.Ads, head ? 0 : -0.065)
      assert.equal(q.hp, head ? 0 : 30)
      assert.equal(p.ammo, 4)
      assert.equal(p.kills, Number(head))
      if (head) {
        tick(defaults.respawn * HZ)
        assert.equal(q.hp, 100)
      }
    } finally {
      room.free()
    }
  }
})

test('one shell produces nine distinct rays, one hit event and one close-range elimination', () => {
  const { room, p, q, a, tick } = duo(3)
  try {
    const events: { type: string; amount: number; head: boolean }[] = []
    a.socket!.send = (data) => {
      if (typeof data === 'string') events.push(JSON.parse(data))
    }
    q.z = 20
    const rays = new Set<string>()
    const trace = room.trace.bind(room)
    room.trace = (...args) => {
      rays.add(JSON.stringify(args[2]))
      return trace(...args)
    }
    tick(1, K.Fire | K.Ads, -0.16)
    assert.equal(rays.size, 9)
    assert.equal(events.filter((e) => e.type === 'shot').length, 1)
    const hits = events.filter((e) => e.type === 'hit')
    assert.equal(hits.length, 1)
    assert.equal(hits[0].amount, 117)
    assert.equal(hits[0].head, false)
    assert.equal(q.hp, 0)
    assert.equal(q.deaths, 1)
    assert.equal(p.kills, 1)
    assert.equal(room.state.blue, 1)
    tick(gear[3].delay - 1, K.Fire)
    assert.equal(p.ammo, gear[3].mag - 1)
    tick(1, K.Fire)
    assert.equal(p.ammo, gear[3].mag - 2)
  } finally {
    room.free()
  }
})

test('shotgun spread and falloff reduce distant hits, solid walls stop the volley', () => {
  const { room, p, q, a, tick } = duo(3)
  try {
    q.z = 14
    tick(1, K.Fire | K.Ads, -0.065)
    const loss = HP - q.hp
    assert(loss > 0 && loss < 9 * gear[3].damage * 0.75)
    tick(gear[3].delay)
    Object.assign(p, { x: 13, z: 12 })
    Object.assign(q, { x: 17, z: 12 })
    room.history.clear()
    room.accept(a, { ...idle(), seq: a.seq + 1, weapon: 3, keys: K.Ads | K.Fire, yaw: -Math.PI / 2 })
    room.step(0)
    assert.equal(p.ammo, gear[3].mag - 2)
    assert.equal(q.hp, HP - loss)
  } finally {
    room.free()
  }
})

test('pellet pattern stays normalized when the view rotates or tilts', () => {
  for (const axis of [dir(0, -0.16), dir(1.2, 1.1), dir(-2, -1.5), { x: 0, y: 1, z: 0 }]) {
    for (let i = 0; i < gear[3].pellets; i++) {
      const { x, y, z } = pelletDirection(axis, i, gear[3].pellets)
      assert(Math.abs(Math.hypot(x, y, z) - 1) < 1e-10)
      const dot = x * axis.x + y * axis.y + z * axis.z
      assert(Math.abs(dot - 1 / Math.hypot(1, i === 0 ? 0 : i % 2 ? 0.035 : 0.066)) < 1e-10)
    }
  }
})
