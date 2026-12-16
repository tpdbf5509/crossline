import { HZ, Key as K, props, STEP, type Prop } from '../../../packages/game-config/index.ts'
import { eye, dir, type Player, type XYZ } from '../../../packages/simulation/index.ts'
import type { Room } from './room.ts'
const dist = (p: XYZ, q: XYZ) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)
export class Interaction {
  items = props()
  pressed = new Map<number, number>()
  grip = new Map<number, { target: number; expires: number }>()
  constructor(private r: Room) {}
  sync(item: Prop) {
    this.r.broadcast('prop', { item })
  }
  carried(p: Player) {
    return this.items.find((i) => i.owner === p.id)
  }
  release(p: Player, launch = false) {
    const item = this.carried(p),
      v = dir(p.yaw, p.pitch),
      o = eye(p)
    if (item) {
      Object.assign(item, {
        ...o,
        owner: 0,
        air: 1,
        vx: launch ? v.x * 15 : 0,
        vy: launch ? v.y * 12 + 3 : 0,
        vz: launch ? v.z * 15 : 0,
        from: launch ? p.id : 0,
      })
      this.sync(item)
    }
    const link = this.grip.get(p.id)
    if (link) {
      const q = this.r.players.get(link.target)
      if (q) {
        q.heldBy = 0
        if (launch) {
          q.vx = v.x * 14
          q.vy = 7
          q.vz = v.z * 14
        }
      }
      this.grip.delete(p.id)
    }
    if (p.heldBy) {
      this.grip.delete(p.heldBy)
      p.heldBy = 0
    }
  }
  reset(p: Player) {
    this.release(p)
    this.pressed.delete(p.id)
    for (const i of this.items) if (i.from === p.id) i.from = 0
  }
  door(p: Player, kick: boolean) {
    const arena = this.r.arena
    const id = arena.blocks.findIndex(
      (b, i) =>
        b.kind === 'door' &&
        !arena.broken.has(i) &&
        Math.abs(p.x - b.x) < b.w / 2 + 0.4 &&
        Math.abs(p.z - b.z) < 2.12,
    )
    if (id < 0) return false
    if (kick) {
      this.r.smash(id, 100)
      return true
    }
    const open = !arena.doors.has(id),
      b = arena.blocks[id]
    if (
      !open &&
      [...this.r.players.values()].some(
        (q) => Math.abs(q.x - b.x) < b.w / 2 + 0.8 && Math.abs(q.z - b.z) < 0.94,
      )
    )
      return true
    arena.door(id, open)
    this.r.broadcast('door', { id, open })
    return true
  }
  pickup(p: Player) {
    const item = this.items.find((i) => !i.owner && !i.air && dist(i, p) < 2.14)
    if (!item) return false
    const o = eye(p),
      v = { x: item.x - o.x, y: item.y - o.y, z: item.z - o.z }
    if (this.r.arena.ray(o, v, 1).block >= 0) return false
    item.owner = p.id
    this.sync(item)
    return true
  }
  act(p: Player, keys: number) {
    const edge = keys & ~(this.pressed.get(p.id) ?? 0)
    this.pressed.set(p.id, keys)
    if (p.heldBy) return true
    if (p.ride) return false
    if (edge & K.Melee && this.door(p, true)) return true
    const item = this.carried(p)
    if (item || this.grip.has(p.id)) {
      if (edge & (K.Throw | K.Grab | K.Use)) this.release(p, !!(edge & (K.Throw | K.Grab)))
      else if (item?.kind === 3 && keys & K.Fire && !p.delay) {
        p.delay = 12
        const o = eye(p),
          v = dir(p.yaw, p.pitch),
          h = this.r.trace(p, o, v, 5)
        if (h.target) this.r.damage(p, h.target, 4, false, 'foam')
        this.r.broadcast('foam', { o, v })
      }
      return true
    }
    if (edge & K.Use && (this.door(p, false) || this.pickup(p))) return true
    if (edge & K.Grab) {
      const q = this.r.trace(p, eye(p), dir(p.yaw, p.pitch), 1.76).target
      if (q && !q.ride && !q.heldBy && !this.grip.has(q.id)) {
        this.release(q)
        q.heldBy = p.id
        this.grip.set(p.id, { target: q.id, expires: this.r.state.tick + HZ * 2 })
      }
      return true
    }
    return false
  }
  advance() {
    for (const [id, link] of this.grip) {
      const p = this.r.players.get(id),
        q = this.r.players.get(link.target)
      if (!p || !q) continue
      const v = dir(p.yaw, 0)
      if (link.expires <= this.r.state.tick || this.r.arena.ray(eye(p), v, 1.62).block >= 0) {
        this.release(p)
        continue
      }
      q.x = p.x + v.x * 1.12
      q.y = p.y + 0.16
      q.z = p.z + v.z * 1.12
    }
    for (const item of this.items)
      if (item.air) {
        item.vy -= 18 * STEP
        const v = { x: item.vx * STEP, y: item.vy * STEP, z: item.vz * STEP }
        const owner = this.r.players.get(item.from)
        const victim =
          owner &&
          [...this.r.players.values()].find(
            (q) => q.hp && q !== owner && Math.min(dist(eye(q), item), dist(q, item)) < 0.94,
          )
        const wall = this.r.arena.ray(item, v, 1).block
        if (wall >= 0 || item.y + v.y < 0.5 || victim || item.air >= HZ * 3) {
          if (victim && owner) {
            this.r.damage(owner, victim, [18, 30, 14, 12][item.kind], false, 'prop')
            victim.vx = item.vx * 0.8
            victim.vz = item.vz * 0.8
          }
          if (wall >= 0) this.r.smash(wall, 40)
          Object.assign(item, { air: 0, from: 0, y: 0.5, vx: 0, vy: 0, vz: 0 })
          this.sync(item)
          continue
        }
        item.x += v.x
        item.y += v.y
        item.z += v.z
        if (++item.air % 5 === 0) this.sync(item)
      }
  }
}
