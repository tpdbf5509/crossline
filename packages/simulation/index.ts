import R from '@dimforge/rapier3d-compat'
import {
  STEP,
  HP,
  Key as K,
  layouts,
  type Input,
  gear,
  handling,
  hulls,
  type Ride,
} from '../game-config/index.ts'
export const ready = R.init()
export function spawn(id: number, team: number, weapon = 0) {
  const s = team === 0 ? 1 : -1
  return {
    id,
    team,
    x: 0,
    y: 0,
    z: s * 24,
    yaw: team === 0 ? 0 : Math.PI,
    pitch: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    stance: 0,
    slide: 0,
    ground: 1,
    slip: 0,
    hp: HP,
    weapon,
    ammo: gear[weapon].mag,
    reserve: gear[weapon].mag * 4,
    reload: 0,
    delay: 0,
    dead: 0,
    kills: 0,
    deaths: 0,
    assists: 0,
    streak: 0,
    flags: 0,
    ride: 0,
    travel: 0,
    lean: 0,
    heldBy: 0,
    kick: 0,
  }
}
export type Player = ReturnType<typeof spawn>
export type XYZ = { x: number; y: number; z: number }
export const height = (p: Player) => [1.95, 1.3, 0.64, 0.46][p.stance]
export const eye = (p: Player) => ({
  x: p.x + p.lean * Math.cos(p.yaw),
  y: p.y + height(p) * 0.8,
  z: p.z - p.lean * Math.sin(p.yaw),
})
export const dir = (yaw: number, pitch: number) => ({
  x: -Math.sin(yaw) * Math.cos(pitch),
  y: Math.sin(pitch),
  z: -Math.cos(yaw) * Math.cos(pitch),
})
// The first ray is the axis carried by the existing shot event. Both views
// and the room reconstruct the same alternating inner and outer pattern.
export function pelletDirection(axis: XYZ, index: number, count: number) {
  if (!index) return axis
  const angle = ((index - 1) * 2 * Math.PI) / (count - 1)
  const radius = index % 2 ? 0.035 : 0.066
  const side = Math.cos(angle) * radius,
    up = Math.sin(angle) * radius
  const flat = Math.hypot(axis.x, axis.z)
  const x = flat ? -axis.z / flat : 1,
    z = flat ? axis.x / flat : 0
  const scale = 1 / Math.hypot(1, radius)
  return {
    x: (axis.x + x * side - z * axis.y * up) * scale,
    y: (axis.y + flat * up) * scale,
    z: (axis.z + z * side + x * axis.y * up) * scale,
  }
}
const rotation = (yaw: number) => ({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })
const identity = rotation(0)
const terrainOnly = 0xffff0001
const noSensors = R.QueryFilterFlags.EXCLUDE_SENSORS
const seatShape = new R.Capsule(0.65, 0.32)
const cameraShape = new R.Ball(0.18)
function bodyShape(type: number, active = false) {
  const h = hulls[type - 1]
  const r = Math.min(0.13, h.height * 0.37)
  return new R.RoundCuboid(
    h.width - r,
    (active ? Math.max(1.95, h.height) : h.height) / 2 - r,
    h.length - r,
    r,
  )
}

// Project the occupied footprint onto the line joining two players.
export function bodyReach(p: Player, dx: number, dz: number) {
  if (!p.ride) return 0.32
  const h = hulls[p.ride - 1],
    c = Math.cos(p.yaw),
    s = Math.sin(p.yaw)
  const d = Math.hypot(dx, dz)
  if (!d) return handling[p.ride - 1].radius
  return (Math.abs(dx * c - dz * s) * h.width + Math.abs(dx * s + dz * c) * h.length) / d
}
export class Arena {
  world = new R.World({ x: 0, y: -22, z: 0 })
  controller = this.world.createCharacterController(0.015)
  // One query capsule per world. Player separation is resolved separately.
  probe = this.world.createCollider(R.ColliderDesc.capsule(0.58, 0.32).setSensor(true))
  private parked = new Map<number, R.Collider>()
  private driven = new Map<number, R.Collider>()
  doors = new Set<number>()
  broken = new Set<number>()
  walls: R.Collider[]
  blocks: (typeof layouts)[number]
  constructor(map = 0) {
    this.blocks = layouts[map]
    this.walls = this.blocks.map((b) => {
      // The four outside faces and the floor are continuous. Plane normals
      // avoid jitter along oversized box faces and bound high airborne jumps.
      const nx = b.kind === 'side' ? -Math.sign(b.x) : 0,
        ny = b.kind === 'floor' ? 1 : 0,
        nz = b.kind === 'end' ? -Math.sign(b.z) : 0
      const desc =
        nx || ny || nz
          ? new R.ColliderDesc(new R.HalfSpace({ x: nx, y: ny, z: nz }))
          : R.ColliderDesc.cuboid(b.w / 2, b.h / 2, b.d / 2)
      return this.world.createCollider(
        desc.setTranslation(b.x + (nx * b.w) / 2, b.y + (ny * b.h) / 2, b.z + (nz * b.d) / 2),
      )
    })
    if (map === 0) this.controller.enableAutostep(0.225, 0.12, false)
    this.world.timestep = STEP
    this.world.step()
  }
  // Parked colliders only change on a seat transition. Never stream idle transforms.
  parking(cars: Ride[]) {
    for (const car of cars) {
      let hit = this.parked.get(car.type)
      if (!hit) {
        hit = this.world.createCollider(
          new R.ColliderDesc(bodyShape(car.type)).setCollisionGroups(0x0002ffff),
        )
        this.parked.set(car.type, hit)
      }
      hit.setEnabled(!car.driver)
      if (!car.driver) {
        hit.setTranslation({ x: car.x, y: car.y + hulls[car.type - 1].height / 2, z: car.z })
        hit.setRotation(rotation(car.yaw))
      }
    }
    this.world.step()
  }
  cameraDistance(origin: XYZ, back: XYZ, max: number) {
    const hit = this.world.castShape(origin, identity, back, cameraShape, 0, max, true, noSensors)
    return hit ? Math.max(0, hit.time_of_impact - 0.035) : max
  }
  clearStanding(at: XYZ, ignore?: number) {
    return !this.world.intersectionWithShape(
      { x: at.x, y: at.y + 1, z: at.z },
      identity,
      seatShape,
      noSensors,
      undefined,
      ignore ? this.parked.get(ignore) : undefined,
    )
  }
  boarding(p: Player, car: Ride) {
    if (car.driver || Math.abs(car.y - p.y) > 0.5) return false
    const v = { x: car.x - p.x, y: car.y - p.y, z: car.z - p.z }
    if (Math.hypot(v.x, v.y, v.z) >= 2.1) return false
    const from = { x: p.x, y: p.y + 1, z: p.z }
    if (
      this.world.castShape(
        from,
        identity,
        v,
        seatShape,
        0,
        1,
        true,
        noSensors,
        undefined,
        this.parked.get(car.type),
      )
    )
      return false
    const h = hulls[car.type - 1]
    return !this.world.intersectionWithShape(
      { x: car.x, y: car.y + Math.max(1.95, h.height) / 2 + 0.03, z: car.z },
      rotation(car.yaw),
      bodyShape(car.type, true),
      noSensors,
      undefined,
      this.parked.get(car.type),
    )
  }
  exitPoint(p: Player, others: Player[]) {
    const h = hulls[p.ride - 1],
      c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    const side = h.width + 0.5,
      end = h.length + 0.5
    const origin = { x: p.x, y: p.y + 1, z: p.z }
    for (const [x, z] of [
      [side, 0],
      [-side, 0],
      [0, end],
      [0, -end],
      [side, end],
      [-side, end],
      [side, -end],
      [-side, -end],
    ]) {
      const v = { x: c * x + s * z, y: 0, z: c * z - s * x }
      if (this.world.castShape(origin, identity, v, seatShape, 0, 1, true, noSensors)) continue
      const foot = { x: p.x + v.x, y: p.y + 0.28, z: p.z + v.z }
      const floor = this.ray(foot, { x: 0, y: -1, z: 0 }, 0.78)
      if (floor.block < 0) continue
      foot.y += 0.016 - floor.distance
      if (!this.clearStanding(foot)) continue
      if (
        others.some(
          (q) =>
            q !== p &&
            q.hp &&
            Math.abs(foot.y - q.y) < 1.95 &&
            Math.hypot(foot.x - q.x, foot.z - q.z) < bodyReach(q, foot.x - q.x, foot.z - q.z) + 0.47,
        )
      )
        continue
      return foot
    }
  }
  door(id: number, open: boolean) {
    if (this.broken.has(id) || this.blocks[id]?.kind !== 'door') return
    if (open) this.doors.add(id)
    else this.doors.delete(id)
    this.walls[id].setEnabled(!open)
    this.world.step()
  }
  break(id: number) {
    if (this.broken.has(id) || !this.blocks[id]?.hp) return
    this.doors.delete(id)
    this.broken.add(id)
    this.world.removeCollider(this.walls[id], false)
    this.world.step()
  }
  ray(o: XYZ, v: XYZ, max: number, exclude = -1) {
    const hit = this.world.castRay(new R.Ray(o, v), max, true, noSensors, terrainOnly, this.walls[exclude])
    return hit
      ? { distance: hit.timeOfImpact, block: this.walls.indexOf(hit.collider) }
      : { distance: max, block: -1 }
  }
  move(p: Player, i: Input, others: Iterable<Player> = []) {
    if (!p.hp || p.heldBy) return
    const k = i.keys,
      has = (b: number) => !!(k & b)
    const prev = p.flags
    const car = handling[p.ride - 1]
    const priorYaw = p.yaw
    if (car) {
      const steer = +has(K.A) - +has(K.D),
        throttle = +has(K.W) - +has(K.S)
      const brake = p.travel * throttle < 0 ? 2 : 1
      p.travel = throttle
        ? Math.max(-car.top * 0.55, Math.min(car.top, p.travel + throttle * brake * car.accel * STEP))
        : p.travel * car.drag
      const yaw =
        p.yaw +
        steer * car.turn * STEP * (0.4 + (0.6 * Math.abs(p.travel)) / car.top) * (p.travel < 0 ? -1 : 1)
      p.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw))
      p.pitch = 0
    } else {
      p.yaw = i.yaw
      p.pitch = i.pitch
    }
    p.flags = k
    if (has(K.Crouch) && !(prev & K.Crouch) && p.ground && prev & K.Run && prev & 15) p.slide = 36
    if (car || !has(K.Crouch) || !p.ground) p.slide = 0
    p.stance = car ? 0 : has(K.Fake) ? 3 : has(K.Prone) ? 2 : has(K.Crouch) ? 1 : 0
    const speed =
      p.stance === 3
        ? 0
        : p.stance === 2
          ? 1.2
          : p.slide
            ? 2.5 + (6.5 * p.slide) / 36
            : p.stance === 1
              ? 2.5
              : has(K.Slow)
                ? 2.2
                : has(K.Ads)
                  ? 3
                  : has(K.Run)
                    ? 7
                    : 4.5
    if (p.slide) p.slide--
    const sx = +has(K.D) - +has(K.A),
      sz = +has(K.S) - +has(K.W),
      factor = speed / (Math.hypot(sx, sz) || 1)
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    if (!car && p.ground && has(K.Jump) && p.stance < 2) p.vy = 7.5
    p.vy -= 22 * STEP
    let probe = this.probe
    let half = Math.max(0.32, height(p) * 0.5)
    if (car) {
      half = Math.max(half, hulls[p.ride - 1].height * 0.5)
      let vehicle = this.driven.get(p.ride)
      if (!vehicle) {
        vehicle = this.world.createCollider(new R.ColliderDesc(bodyShape(p.ride, true)).setSensor(true))
        this.driven.set(p.ride, vehicle)
      }
      probe = vehicle
      // A corner cannot rotate into a wall while steering in place.
      if (
        p.yaw !== priorYaw &&
        this.world.intersectionWithShape(
          { x: p.x, y: p.y + half + 0.01, z: p.z },
          rotation(p.yaw),
          probe.shape,
          noSensors,
        )
      )
        p.yaw = priorYaw
      probe.setRotation(rotation(p.yaw))
    } else if (Math.abs(probe.halfHeight() - (half - 0.32)) > 1e-6) probe.setHalfHeight(half - 0.32)
    probe.setTranslation({ x: p.x, y: p.y + half, z: p.z })
    this.controller.computeColliderMovement(
      probe,
      {
        x: ((car ? -Math.sin(p.yaw) * p.travel : (sx * c + sz * s) * factor) + p.vx) * STEP,
        y: p.vy * STEP,
        z: ((car ? -Math.cos(p.yaw) * p.travel : (sz * c - sx * s) * factor) + p.vz) * STEP,
      },
      noSensors,
    )
    const d = this.controller.computedMovement()
    p.ground = +this.controller.computedGrounded()
    if (p.ground && p.vy < 0) p.vy = p.vy < -11 ? -p.vy * 0.39 : 0
    p.y += d.y
    let ok = true
    for (const q of others)
      if (q.id !== p.id && q.hp && q.y + height(q) > p.y && p.y + height(p) > q.y) {
        const x = p.x - q.x,
          z = p.z - q.z,
          next = (x + d.x) ** 2 + (z + d.z) ** 2
        if (next < (bodyReach(p, x, z) + bodyReach(q, x, z) + 0.14) ** 2 && next < x * x + z * z) {
          ok = false
          break
        }
      }
    if (ok) {
      p.x += d.x
      p.z += d.z
    }
    if (car && (!ok || Math.hypot(d.x, d.z) < Math.abs(p.travel) * STEP * 0.45)) p.travel *= -0.19
    const friction = p.slip > 0 ? 0.99 : p.ground ? 0.86 : 0.965
    p.vx *= friction
    p.vz *= friction
    if (p.slip) p.slip--
    p.lean = 0
    const lean = +has(K.LeanR) - +has(K.LeanL)
    if (!car && lean && p.stance < 2) {
      const free = this.ray(eye(p), { x: c * lean, y: 0, z: -s * lean }, 0.7).distance
      p.lean = lean * Math.min(0.36, Math.max(0, free - 0.34))
    }
  }
  free() {
    this.world.free()
  }
}
