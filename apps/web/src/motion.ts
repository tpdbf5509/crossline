import { HZ } from '../../../packages/game-config/index.ts'
import type { Player } from '../../../packages/simulation/index.ts'

export const tickMs = 1000 / HZ
// Approximate Valorant sensitivity units. Counts come from the browser, not a DPI estimate.
export const radiansPerCount = (0.07 * Math.PI) / 180
export const wrap = (r: number) => Math.atan2(Math.sin(r), Math.cos(r))
export function sensitivity(value: unknown, legacy: unknown) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0.001 && value <= 10) return value
  if (typeof legacy === 'number' && legacy >= 0 && legacy <= 100 && legacy !== 45)
    return Math.round(((0.0004 + legacy * 0.000039) / radiansPerCount) * 1000) / 1000
  return 0.5
}
export type Look = { yaw: number; pitch: number }
export function turn(look: Look, dx: number, dy: number, gain: number, driving: boolean) {
  const angle = gain * radiansPerCount
  look.yaw = wrap(look.yaw - dx * angle)
  look.pitch = Math.max(driving ? -1.18 : -1.5, Math.min(driving ? 0.26 : 1.5, look.pitch - dy * angle))
}
export function follow(look: Look, before: Pick<Player, 'ride' | 'yaw' | 'hp'> | undefined, p: Player) {
  if (p.ride) {
    if (before?.ride === p.ride) look.yaw = wrap(look.yaw + p.yaw - before.yaw)
    else {
      look.yaw = p.yaw
      look.pitch = -0.31
    }
  } else if (!before || (!before.hp && p.hp)) {
    look.yaw = p.yaw
    look.pitch = p.pitch
  }
}

export function blendPose(a: Player, b: Player, n: number): Player {
  if (
    !a.hp ||
    !b.hp ||
    a.ride !== b.ride ||
    a.heldBy !== b.heldBy ||
    Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > 3
  )
    return b
  const f = Math.max(0, Math.min(1, n))
  return {
    ...b,
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    yaw: wrap(a.yaw + wrap(b.yaw - a.yaw) * f),
    pitch: a.pitch + (b.pitch - a.pitch) * f,
  }
}

// A long background pause must not produce a train of stale movement commands.
export function advanceClock(next: number, now: number, run: (at: number) => void) {
  if (!next || now - next >= 3 * tickMs) next = now
  while (next <= now) {
    run(next)
    next += tickMs
  }
  return next
}

// Keep visual continuity only between compatible poses. The next prediction always
// uses the fully reconciled simulation state, never a smoothed camera position.
export class LocalMotion {
  previous?: { p: Player; at: number }
  offset = { x: 0, y: 0, z: 0 }
  correct(before: Player, after: Player) {
    const v = this.offset
    const x = before.x - after.x,
      y = before.y - after.y,
      z = before.z - after.z
    v.x += x
    v.y += y
    v.z += z
    const threshold = 0.55 + Math.min(1.45, Math.abs(after.travel) * 0.075)
    if (
      !before.hp ||
      !after.hp ||
      before.ride !== after.ride ||
      before.heldBy !== after.heldBy ||
      Math.hypot(x, y, z) > threshold
    ) {
      this.previous = undefined
      v.x = v.y = v.z = 0
      return
    }
    // Limit accumulated errors under render stalls continuously, rather than
    // throwing away the entire offset on the first tick crossing a threshold.
    const size = Math.hypot(v.x, v.y, v.z),
      cap = threshold * 2
    if (size > cap) {
      v.x *= cap / size
      v.y *= cap / size
      v.z *= cap / size
    }
    if (this.previous) {
      // Move both interpolation endpoints by the same correction.
      const p = this.previous.p
      this.previous.p = { ...p, x: p.x - x, y: p.y - y, z: p.z - z }
    }
  }
  sample(p: Player, now: number, dt: number) {
    const last = this.previous
    const at = last ? blendPose(last.p, p, (now - last.at) / tickMs) : p
    const v = this.offset
    // Slow a large car correction instead of snapping a full chassis width in a frame.
    const distance = Math.hypot(v.x, v.y, v.z)
    const a = Math.max(
      Math.exp(-dt * (p.ride ? 13 : 19)),
      1 - (dt * (p.ride ? 6 : 3)) / Math.max(distance, 0.0001),
    )
    v.x *= a
    v.y *= a
    v.z *= a
    return { ...at, x: at.x + v.x, y: at.y + v.y, z: at.z + v.z }
  }
}

// Normally run at wall-clock speed. The target only steers the rate, so a
// burst of frames after jitter cannot advance multiple ticks in one refresh.
export class Playback {
  private tick?: number
  private time = 0
  sample(now: number, latest: number, received: number) {
    const target = Math.min(latest, latest - 5 + Math.max(0, now - received) / tickMs)
    const elapsed = Math.max(0, now - this.time)
    this.time = now
    if (this.tick === undefined || elapsed > 250 || latest - this.tick > 24) this.tick = target
    else {
      const step = elapsed / tickMs
      const error = target - this.tick - step
      const rate = 1 + Math.min(0.12, Math.max(-0.12, error * 0.045))
      this.tick = Math.min(latest, this.tick + step * rate)
    }
    return this.tick
  }
}

// Physical motion drives effects. Do not trigger a landing on a respawn,
// switching actor, network reset or exiting a vehicle.
export class CameraMotion {
  distance = 4.46
  private actor?: { id: number; ride: number; x: number; z: number; hp: number }
  private fall = 0
  private pulse = 0
  private age = 0
  private speed = 0
  sample(p: Player, dt: number, shake: number, obstacle = 4.46) {
    const a = this.actor
    const d = a ? Math.hypot(p.x - a.x, p.z - a.z) : 0
    const continuous = a && p.hp && a.hp && a.id === p.id && a.ride === p.ride && d < 3 && dt > 0 && dt <= 0.1
    if (!continuous) {
      this.fall = this.pulse = this.age = this.speed = 0
      this.distance = obstacle
    }
    this.actor = { id: p.id, ride: p.ride, x: p.x, z: p.z, hp: p.hp }
    const velocity = p.ride ? Math.abs(p.travel) : continuous ? Math.min(d / dt, 12) : 0
    this.speed += (velocity - this.speed) * (1 - Math.exp(-dt * 13))
    // Obstructions shorten the arm immediately. A cleared corner releases it smoothly.
    this.distance = Math.min(obstacle, this.distance + (obstacle - this.distance) * (1 - Math.exp(-dt * 7)))
    this.age += dt
    let landed = 0
    if (!p.ride && p.hp && !p.ground) this.fall = Math.max(this.fall, -p.vy)
    else if (this.fall > 0) {
      landed = Math.min(1, Math.max(0, (this.fall - 3) / 9))
      if (landed) {
        this.pulse = landed
        this.age = 0
      }
      this.fall = 0
    }
    const intensity = shake / 100
    const dip =
      intensity > 0 && this.age < 0.32
        ? this.pulse * Math.cos(this.age * 24) * Math.exp(-this.age * 13) * 0.175 * intensity
        : 0
    const rush = intensity * Math.min(1, Math.max(0, (this.speed - 5.45) / (p.ride ? 5.5 : 2.3)))
    return { distance: this.distance, landed, dip, rush }
  }
}
