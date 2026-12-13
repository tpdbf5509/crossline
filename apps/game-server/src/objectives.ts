import {
  HZ,
  controlPoints,
  gear,
  itemSpots,
  station,
  Key,
  objectives,
} from '../../../packages/game-config/index.ts'
import type { Player } from '../../../packages/simulation/index.ts'
import type { Room } from './room.ts'
import { randomInt } from './random.ts'
function near(p: Player, [x, z]: number[], range: number) {
  return Math.hypot(p.x - x, p.z - z) < range && p.y < 2.3
}
export class Goals {
  data = objectives()
  captured = [0, 0, 0]
  last = ''
  start(room: Room) {
    if (room.rules.mode === 'royale') this.data.items = itemSpots.map(() => randomInt(8))
    this.sync(room)
  }
  sync(room: Room) {
    const json = JSON.stringify(this.data)
    if (this.last === json) return
    room.broadcast('objective', { data: this.data })
    this.last = json
  }
  pickup(p: Player) {
    const i = itemSpots.findIndex((point, k) => this.data.items[k] >= 0 && near(p, point, 2))
    if (i < 0) return false
    const weapon = this.data.items[i],
      g = gear[weapon]
    Object.assign(p, { weapon, ammo: g.mag, reserve: g.mag * 4, delay: 12, reload: 0 })
    this.data.items[i] = -1
    return true
  }
  advance(r: Room) {
    if (r.state.phase !== 1) return
    const mode = r.rules.mode,
      f = r.state,
      d = this.data
    if (mode !== 'control' && mode !== 'royale' && mode !== 'device') return
    const alive = [...r.players.values()].filter((p) => p.hp)
    if (mode === 'control') {
      controlPoints.forEach((point, j) => {
        const on = alive.filter((p) => near(p, point, 3.1))
        const diff = on.reduce((sum, p) => sum + (p.team ? 1 : -1), 0)
        this.captured[j] = Math.max(-HZ * 2, Math.min(HZ * 2, this.captured[j] + Math.sign(diff)))
        if (Math.abs(this.captured[j]) === HZ * 2) d.owners[j] = +(this.captured[j] > 0)
        if (!this.captured[j]) d.owners[j] = -1
        if (f.time % HZ === 0 && d.owners[j] !== -1) {
          if (d.owners[j]) f.red++
          else f.blue++
        }
      })
      if (Math.max(f.blue, f.red) >= r.rules.limit || !f.time) r.finish()
    } else if (mode === 'royale') {
      d.radius = Math.max(1, Math.ceil((38 * f.time) / (r.rules.seconds * HZ)))
      if (f.time % HZ === 0)
        for (const p of alive) if (Math.hypot(p.x, p.z) > d.radius) r.damage(p, p, 35, false, 'zone')
      const left = alive.filter((p) => p.hp)
      if (left.length <= 1 || !f.time) r.finish(left.length === 1 ? left[0].id : 0)
    } else {
      const actor = alive.find(
        (p) => p.team === +d.installed && !p.ride && near(p, station, 3) && p.flags & Key.Use,
      )
      if (actor) {
        if (actor.id !== d.actor) d.progress = 0
        d.actor = actor.id
        d.progress++
      } else {
        d.actor = 0
        d.progress = 0
      }
      let victor = -1
      if (d.progress >= HZ * 2) {
        if (d.installed) victor = 1
        else {
          d.installed = true
          d.progress = 0
          d.actor = 0
          f.time = 25 * HZ
        }
      }
      if (!alive.some((p) => p.team)) victor = 0
      else if (!d.installed && !alive.some((p) => !p.team)) victor = 1
      else if (!f.time) victor = d.installed ? 0 : 1
      if (victor !== -1) {
        if (victor) f.red++
        else f.blue++
        if (Math.max(f.blue, f.red) >= r.rules.limit) {
          r.finish()
          return
        }
        d.round++
        d.installed = false
        d.actor = 0
        d.progress = 0
        f.time = r.rules.seconds * HZ
        r.shots = []
        r.puddles = []
        for (const p of r.players.values()) r.respawn(p)
      }
    }
    if (f.tick % 8 === 0) this.sync(r)
  }
}
