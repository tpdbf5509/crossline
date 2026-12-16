import { Interaction } from './interaction.ts'
import { Goals } from './objectives.ts'
import { randomInt } from './random.ts'
type WebSocket = {
  readyState: number
  bufferedAmount: number
  send(data: string | Uint8Array): void
  close(code?: number): void
}
import {
  Arena,
  spawn,
  dir,
  pelletDirection,
  eye,
  height,
  bodyReach,
  type XYZ,
  type Player,
} from '../../../packages/simulation/index.ts'
import {
  Key as K,
  gear,
  fleet,
  teamGame,
  type Ride,
  idle,
  HZ,
  HP,
  defaults,
  GRACE,
  ROOM_CAP,
  SNAP_EVERY,
  STEP,
  type Input,
} from '../../../packages/game-config/index.ts'
import { message, rows, frameEncoder, type Baseline, type Info } from '../../../packages/protocol/index.ts'

export type Rules = typeof defaults & { private: boolean; practice: boolean; teamSize?: 2 | 5 }
export type Seat = {
  paint: number
  uid?: string
  joined: number
  id: number
  name: string
  skin: number
  spec: boolean
  socket?: WebSocket
  token: string
  until: number
  last: number
  seq: number
  ack: number
  queue: Input[]
  input: Input
  rtt: number
  lastChat: number
  ready: boolean
}
type Shot = XYZ & { v: XYZ; owner: number; weapon: number; life: number }
const distance = (a: XYZ, b: XYZ) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const add = (o: XYZ, v: XYZ, n: number) => ({ x: o.x + v.x * n, y: o.y + v.y * n, z: o.z + v.z * n })
const fresh = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
function intersect(o: XYZ, v: XYZ, c: XYZ, r: number) {
  const x = c.x - o.x,
    y = c.y - o.y,
    z = c.z - o.z,
    d = x * v.x + y * v.y + z * v.z
  const det = r * r - x * x - y * y - z * z + d * d
  return d > 0 && det >= 0 ? Math.max(0, d - Math.sqrt(det)) : Infinity
}
export class Room {
  matchId = crypto.randomUUID()
  started = 0
  rewardable = false
  onEnd?: (room: Room, winner: number) => void
  tools = new Interaction(this)
  goals = new Goals()
  countdown = 0
  arena: Arena
  seats = new Map<number, Seat>()
  players = new Map<number, Player>()
  host = 0
  director = 0
  paused = false
  event = 0
  state: Info = { tick: 0, time: 0, red: 0, blue: 0, phase: 0, chaos: 0 }
  durability: number[]
  history = new Map<number, Map<number, Player>>()
  private waitingDirty = true
  bases = new Map<number, Baseline>()
  shots: Shot[] = []
  puddles: (XYZ & { end: number })[] = []
  assists = new Map<number, Map<number, number>>()
  diedAt = new Map<number, number>()
  ending = 0
  chaosEnd = 0
  cars: Ride[]
  ramAt = new Map<number, number>()
  constructor(
    public code: string,
    public rules: Rules,
  ) {
    this.arena = new Arena(rules.map)
    this.durability = this.arena.blocks.map((b) => b.hp)
    this.cars = fleet(rules.practice, rules.mode, rules.map)
    this.arena.parking(this.cars)
    this.state.time = rules.seconds * HZ
  }
  get playing() {
    return [...this.seats.values()].filter((s) => !s.spec)
  }
  get team() {
    return teamGame(this.rules.mode)
  }
  canJoin(spec = false) {
    if (!spec && this.rules.mode === 'royale' && this.state.phase) return false
    if (this.ending || (this.rules.practice && this.seats.size)) return false
    if (!spec && this.rules.teamSize)
      return !this.state.phase && this.playing.length < 2 * this.rules.teamSize
    return spec ? this.seats.size - this.playing.length < 2 : this.playing.length < ROOM_CAP
  }
  broadcast(type: string, data: object = {}) {
    const m = message(type, { ...data, eventId: ++this.event, tick: this.state.tick })
    for (const s of this.seats.values()) if (s.socket?.readyState === 1) s.socket.send(m)
  }
  get prepared() {
    const size = this.rules.teamSize
    const seats = this.playing
    return (
      !this.state.phase &&
      seats.length >= 2 &&
      (!size ||
        (seats.length === size * 2 &&
          seats.filter((s) => this.players.get(s.id)?.team === 0).length === size)) &&
      seats.every((s) => s.socket?.readyState === 1 && (s.id === this.host || s.ready))
    )
  }
  roster() {
    this.waitingDirty = true
    if (this.rules.teamSize && !this.prepared) this.countdown = 0
    this.broadcast('roster', {
      seats: [...this.seats.values()].map(({ id, name, skin, paint, spec, ready, socket }) => ({
        id,
        name,
        skin,
        paint,
        spec,
        ready,
        team: this.players.get(id)?.team,
        online: !!socket,
      })),
      prepared: this.prepared,
      countdown: this.countdown,
      phase: this.state.phase,
      host: this.host,
      director: this.director,
      paused: this.paused,
    })
  }
  attach(seat: Seat, socket: WebSocket) {
    const old = seat.socket
    seat.socket = socket
    if (!seat.spec && !this.seats.get(this.host)?.socket) this.host = seat.id
    seat.token = fresh()
    seat.until = 0
    seat.ack = 0
    seat.queue = []
    seat.last = this.state.tick
    seat.input = { ...idle(), seq: seat.seq, weapon: this.players.get(seat.id)?.weapon ?? 0 }
    old?.close(4001)
    socket.send(
      message('welcome', {
        id: seat.id,
        token: seat.token,
        code: this.code,
        rules: this.rules,
        seq: seat.seq,
        objective: this.goals.data,
        props: this.tools.items,
        doors: [...this.arena.doors],
        cars: this.cars,
        broken: [...this.arena.broken],
        puddles: this.puddles,
      }),
    )
    this.roster()
  }
  join(socket: WebSocket, name: string, skin: number, weapon: number, spec = false, paint = 0) {
    if (!this.canJoin(spec)) throw Error('full')
    let id = 1
    while (this.seats.has(id)) id++
    const s: Seat = {
      paint,
      joined: Date.now(),
      id,
      name,
      skin,
      spec,
      until: 0,
      token: '',
      last: 0,
      seq: 0,
      ack: 0,
      queue: [],
      input: idle(),
      rtt: 0,
      lastChat: -100,
      ready: false,
    }
    this.seats.set(id, s)
    if (!spec) {
      if (!this.host) this.host = id
      const blue = [...this.players.values()].filter((p) => !p.team).length
      const p = spawn(id, +(blue * 2 > this.players.size), weapon)
      this.players.set(id, p)
      this.respawn(p)
    }
    this.attach(s, socket)
    if (this.rules.practice) {
      for (let n = 2; n <= 6; n++) {
        const bot = spawn(n, 1)
        this.players.set(n, bot)
        this.respawn(bot)
      }
      this.start()
    } else if (!this.rules.private && this.playing.length >= 2 && !this.state.phase) {
      if (this.rules.mode === 'royale' && this.playing.length < 10)
        this.countdown ||= this.state.tick + 15 * HZ
      else this.start()
    }
    return s
  }
  leave(s: Seat, now: number, explicit = false) {
    const player = this.players.get(s.id)
    if (player) this.tools.reset(player)
    s.socket = undefined
    if (!this.state.phase) s.ready = false
    s.input.keys = 0
    s.queue = []
    s.until = now + GRACE
    if (explicit) this.remove(s)
    else {
      if (this.director === s.id || this.host === s.id) this.paused = false
      if (this.host === s.id) this.host = this.playing.find((t) => t.socket)?.id ?? s.id
      this.roster()
    }
  }
  remove(s: Seat) {
    const p = this.players.get(s.id)
    if (p?.ride) this.park(p)
    this.seats.delete(s.id)
    this.players.delete(s.id)
    this.shots = this.shots.filter((a) => a.owner !== s.id)
    this.assists.delete(s.id)
    for (const m of this.assists.values()) m.delete(s.id)
    if (s.id === this.host || s.id === this.director) this.paused = false
    if (s.id === this.host) this.host = this.playing.find((t) => t.socket)?.id ?? this.playing[0]?.id ?? 0
    if (s.id === this.director) this.director = 0
    this.roster()
  }
  respawn(p: Player) {
    this.tools.reset(p)
    if (p.ride) this.park(p)
    if (this.rules.mode === 'brawl') p.weapon = randomInt(gear.length)
    if (this.rules.mode === 'royale') p.weapon = 9
    Object.assign(p, spawn(p.id, p.team, p.weapon), { kills: p.kills, deaths: p.deaths, assists: p.assists })
    const others = [...this.players.values()].filter((q) => q.id !== p.id && q.hp)
    const spots = [p.z, p.z + Math.sign(p.z) * 3.2].flatMap((z) =>
      [0, -10, 10, -6, 6, -18, 18].map((x) => ({ x, y: 0, z })),
    )
    const spot =
      spots.find((a) => others.every((b) => distance(a, b) > 3) && this.arena.clearStanding(a)) ??
      spots.find((a) => this.arena.clearStanding(a)) ??
      spots[0]
    Object.assign(p, spot)
    if (this.rules.practice && p.id !== 1) {
      const x = (p.id - 4) * 3.6
      // Reuse the center lane but move side targets off stairs, walls and parked rides.
      const candidate = (p.id === 4 ? [13, 11, 16] : [4, 7, 2, 12, -4])
        .map((z) => ({ x, y: 0, z }))
        .find((at) => this.arena.clearStanding(at) && others.every((q) => distance(at, q) > 1.4))
      if (candidate) Object.assign(p, candidate)
    }
    this.assists.delete(p.id)
    this.diedAt.delete(p.id)
  }
  start() {
    if (this.state.phase) return
    this.shots = []
    this.puddles = []
    this.started = Date.now()
    this.state.phase = 1
    this.goals.start(this)
    for (const p of this.players.values()) this.respawn(p)
    this.broadcast('start')
    if (this.rules.teamSize) this.roster()
  }
  control(s: Seat, type: string, target: number, other?: number) {
    if (!this.rules.private || this.ending) return
    const size = this.rules.teamSize
    if (type === 'team' || type === 'swap') {
      if (!size || s.spec || this.state.phase || this.countdown) return
      const first = type === 'team' ? s : this.seats.get(target)
      const second = type === 'swap' && other !== undefined ? this.seats.get(other) : undefined
      if (!first?.socket || first.spec) return
      const p = this.players.get(first.id)!
      if (type === 'swap') {
        if (s.id !== this.host || !second?.socket || second.spec) return
        const q = this.players.get(second.id)!
        if (q.team === p.team) return
        q.team = p.team
        second.ready = false
      } else if (
        target !== 1 - p.team ||
        [...this.players.values()].filter((t) => t.team === target).length >= size
      )
        return
      p.team = 1 - p.team
      first.ready = false
      if (second) this.respawn(this.players.get(second.id)!)
      this.respawn(p)
    }
    if (type === 'ready' && !s.spec && !this.state.phase && (!size || s.id !== this.host)) s.ready = !s.ready
    if (type === 'director' && this.host === s.id && this.seats.get(target)?.spec) this.director = target
    if (this.host === s.id || this.director === s.id) {
      if (type === 'start' && this.prepared) {
        if (size) this.countdown ||= this.state.tick + 5 * HZ
        else this.start()
      }
      if (type === 'pause' && this.state.phase) this.paused = !this.paused
    }
    this.roster()
  }
  accept(s: Seat, i: Input) {
    if (i.seq <= s.seq || i.seq > s.seq + 2048 || i.ack > this.state.tick) return false
    s.seq = i.seq
    s.ack = i.ack
    s.last = this.state.tick
    if (s.spec || (this.rules.teamSize && !this.state.phase)) return true
    if (s.queue.length >= 5) s.queue.shift()
    s.queue.push(i)
    return true
  }
  damage(p: Player, q: Player, amount: number, head = false, kind = 'hit') {
    if (!q.hp || this.state.phase !== 1 || (p !== q && this.team && q.team === p.team)) return
    q.hp = Math.max(0, q.hp - amount)
    if (!this.assists.has(q.id)) this.assists.set(q.id, new Map())
    this.assists.get(q.id)!.set(p.id, this.state.tick)
    this.broadcast('hit', { from: p.id, to: q.id, amount, head, kind, hp: q.hp })
    if (q.hp) return
    this.tools.reset(q)
    if (q.ride) this.park(q)
    this.diedAt.set(q.id, this.state.tick)
    q.dead = this.rules.respawn * HZ
    q.deaths++
    q.streak = 0
    if (p !== q) {
      p.kills++
      p.streak++
      if (this.team) {
        if (p.team) this.state.red++
        else this.state.blue++
      }
    }
    for (const [id, t] of this.assists.get(q.id)!)
      if (id !== p.id && id !== q.id && this.players.has(id) && this.state.tick - t < 8 * HZ)
        this.players.get(id)!.assists++
    this.broadcast('kill', { from: p.id, to: q.id, streak: p.streak, kind, weapon: p.weapon })
    if (
      ['tdm', 'dm', 'brawl'].includes(this.rules.mode) &&
      !this.rules.practice &&
      (this.team ? Math.max(this.state.red, this.state.blue) : p.kills) >= this.rules.limit
    )
      this.finish()
  }
  finish(winner = 0) {
    if (this.ending) return
    this.state.phase = 2
    this.ending = this.state.tick + HZ * 15
    this.paused = false
    if (!this.rules.practice && this.onEnd) this.onEnd(this, winner)
    this.broadcast('result', {
      winner,
      red: this.state.red,
      blue: this.state.blue,
      stats: [...this.players.values()].map(({ id, team, kills, deaths, assists }) => ({
        id,
        team,
        kills,
        deaths,
        assists,
      })),
    })
  }
  smash(id: number, amount: number) {
    if (!this.state.phase || !this.durability[id]) return
    this.durability[id] = Math.max(0, this.durability[id] - amount)
    if (!this.durability[id]) {
      this.arena.break(id)
      this.broadcast('break', { id })
    }
  }
  trace(p: Player, o: XYZ, v: XYZ, max: number, past?: Map<number, Player>, exclude = -1) {
    const wall = this.arena.ray(o, v, max, exclude)
    let d = wall.distance,
      target: Player | undefined,
      head = false
    for (const q of this.players.values()) {
      if (!q.hp || q === p || (this.team && p.team === q.team)) continue
      const h = past?.get(q.id) ?? q
      if (!h.hp) continue
      const hi = height(h)
      const face = intersect(o, v, eye(h), this.state.chaos === 1 ? 0.78 : 0.42)
      const body = Math.min(
        ...[0.22, 0.47, 0.59].map((f) => intersect(o, v, { ...h, y: h.y + hi * f }, 0.39)),
      )
      if (Math.min(face, body) < d) {
        d = Math.min(face, body)
        target = q
        head = face < body
      }
    }
    return { d, target, head, block: target ? -1 : wall.block }
  }
  fire(p: Player, s: Seat) {
    const melee = !!(p.flags & K.Melee)
    const w = melee ? 8 : p.weapon,
      g = gear[w],
      o = eye(p),
      v = dir(p.yaw, p.pitch)
    if (p.delay || p.reload || p.stance === 3) return
    if (g.mag && !p.ammo && this.state.chaos !== 2) return
    if ((w === 6 || w === 7) && this.shots.length >= 16) return
    if (g.mag && this.state.chaos !== 2) p.ammo--
    p.delay = g.delay
    if (this.state.chaos === 4) {
      p.vx -= v.x * 7
      p.vz -= v.z * 7
    }
    if (w === 6 || w === 7) {
      this.shots.push({ ...o, v, owner: p.id, weapon: w, life: HZ * 3 })
      this.broadcast('shot', { from: p.id, o, end: add(o, v, 90), weapon: w })
      return
    }
    const lag = Math.min(9, Math.round(((s.rtt / 2 + 75) * HZ) / 1000))
    const past = this.history.get(this.state.tick - lag)
    const lift = p.kick * 0.00018
    if (w < 6) p.kick = Math.min(90, p.kick + (p.flags & K.Ads ? 11 : 17))
    const spread = (p.flags & 15 ? 0.009 : 0) + (p.flags & K.Ads ? 0 : 0.003)
    const axis = dir(p.yaw + (Math.random() - 0.5) * spread, p.pitch + lift + (Math.random() - 0.5) * spread)
    // Resolve an entire volley before removing a defeated target from subsequent traces.
    const hits =
      g.pellets > 1 ? new Map<Player, { amount: number; head: boolean; kind: string }>() : undefined
    const impact = (q: Player, amount: number, head: boolean, kind: string) => {
      if (!hits) return this.damage(p, q, amount, head, kind)
      const prev = hits.get(q)
      if (!prev) hits.set(q, { amount, head, kind })
      else {
        prev.amount += amount
        prev.head ||= head
        if (kind === 'hit') prev.kind = kind
      }
    }
    // Full damage through five game units, tapering to 40% at fourteen.
    const damageAt = (distance: number) =>
      g.pellets > 1 ? g.damage * (1 - 0.6 * Math.min(1, Math.max(0, (distance - 5) / 9))) : g.damage
    for (let j = 0; j < g.pellets; j++) {
      const direction = pelletDirection(axis, j, g.pellets)
      const hit = this.trace(p, o, direction, g.range, past)
      if (!j)
        this.broadcast('shot', { from: p.id, o, end: add(o, direction, hit.d), weapon: w, wall: hit.block })
      if (hit.target) {
        const q = hit.target,
          back = melee && Math.cos(p.yaw - q.yaw) > 0.7 && hit.d < 1.65
        const head = hit.head && w < 8
        const lethal = back || (head && g.id === 'sr01')
        impact(q, lethal ? HP : Math.round(damageAt(hit.d) * (head ? 1.5 : 1)), head, back ? 'sneak' : 'hit')
        if (w >= 8) {
          q.vx += v.x * 12
          q.vz += v.z * 12
          q.vy = 4
        }
      } else {
        const material = this.arena.blocks[hit.block]?.kind
        this.smash(hit.block, g.coverDamage)
        if (w >= 6 || !['steel', 'glass', 'door'].includes(material)) continue
        const point = add(o, direction, hit.d)
        const bounce = material === 'steel'
        const next = { ...direction }
        if (bounce) {
          const wall = this.arena.blocks[hit.block]
          if (Math.abs(point.x - wall.x) / wall.w > Math.abs(point.z - wall.z) / wall.d) next.x *= -1
          else next.z *= -1
        }
        const follow = this.trace(p, point, next, g.range - hit.d, past, hit.block)
        if (!j) this.broadcast('trail', { o: point, end: add(point, next, follow.d), bounce })
        if (follow.target)
          impact(
            follow.target,
            Math.ceil(damageAt(hit.d + follow.d) * 0.5),
            false,
            bounce ? 'bounce' : 'pierce',
          )
      }
    }
    if (hits) for (const [q, hit] of hits) this.damage(p, q, hit.amount, hit.head, hit.kind)
  }
  projectiles() {
    this.shots = this.shots.filter((a) => {
      const owner = this.players.get(a.owner)
      if (!owner) return false
      const speed = STEP * (a.weapon === 6 ? 28 : 19)
      const hit = this.trace(owner, a, a.v, speed)
      Object.assign(a, add(a, a.v, hit.d))
      if (hit.d === speed && --a.life) return true
      const o = { x: a.x, y: a.y, z: a.z }
      if (a.weapon === 6) {
        this.smash(hit.block, gear[a.weapon].coverDamage)
        for (const q of this.players.values()) {
          const t = eye(q),
            d = distance(t, o)
          if (!q.hp || d > 5 || (this.team && q !== owner && q.team === owner.team)) continue
          const k = (5 - d) * 3
          q.vx += ((t.x - o.x) * k) / (d || 1)
          q.vz += ((t.z - o.z) * k) / (d || 1)
          q.vy = k
          this.damage(owner, q, Math.ceil((k / 15) * gear[a.weapon].damage), false, 'boom')
        }
      } else {
        if (hit.target) this.damage(owner, hit.target, gear[a.weapon].damage)
        this.puddles.push({ ...o, y: 0, end: this.state.tick + 5 * HZ })
      }
      this.broadcast('burst', { o, weapon: a.weapon })
      return false
    })
    this.puddles = this.puddles.filter((a) => a.end > this.state.tick)
    for (const a of this.puddles)
      for (const p of this.players.values())
        if (!p.slip && distance(a, p) < 1.9) {
          p.slip = 45
          p.vx = -Math.sin(p.yaw) * 8
          p.vz = -Math.cos(p.yaw) * 8
        }
  }
  park(p: Player) {
    const car = this.cars.find((c) => c.driver === p.id)
    if (!car) return
    Object.assign(car, { driver: 0, x: p.x, z: p.z, y: p.y, yaw: p.yaw })
    p.ride = 0
    p.travel = 0
    this.arena.parking([car])
    this.broadcast('vehicle', { car })
  }
  interact(p: Player) {
    if (p.ride) {
      const point = p.ground && this.arena.exitPoint(p, [...this.players.values()])
      if (!point) {
        this.seats.get(p.id)?.socket?.send(
          message('error', {
            reason: p.ground
              ? '내릴 자리가 좁습니다. 조금 더 이동하세요.'
              : '바닥에 닿은 뒤 내릴 수 있습니다.',
          }),
        )
        return
      }
      this.park(p)
      Object.assign(p, point, { vx: 0, vy: 0, vz: 0 })
      return
    }
    if (!p.ground) return
    if (this.rules.mode === 'royale' && this.goals.pickup(p)) return
    const car = this.cars
      .filter((c) => !c.driver && distance(p, c) < 2.1)
      .sort((a, b) => distance(p, a) - distance(p, b))
      .find((c) => this.arena.boarding(p, c))
    if (!car) return
    const vehicle = { ...p, ride: car.type, yaw: car.yaw }
    if (
      [...this.players.values()].some(
        (q) =>
          q !== p &&
          q.hp &&
          distance(q, car) <
            Math.max(
              1.25,
              bodyReach(vehicle, q.x - car.x, q.z - car.z) + bodyReach(q, q.x - car.x, q.z - car.z) + 0.14,
            ),
      )
    )
      return
    car.driver = p.id
    p.ride = car.type
    p.x = car.x
    p.y = car.y
    p.z = car.z
    p.yaw = car.yaw
    p.travel = 0
    this.arena.parking([car])
    this.broadcast('vehicle', { car })
  }
  impact(p: Player) {
    if (Math.abs(p.travel) < 4) return
    for (const q of this.players.values()) {
      const key = p.id * 16 + q.id
      if (
        p === q ||
        !q.hp ||
        (this.team && p.team === q.team) ||
        distance(p, q) > bodyReach(p, p.x - q.x, p.z - q.z) + bodyReach(q, p.x - q.x, p.z - q.z) + 0.43 ||
        (this.ramAt.get(key) ?? -100) + HZ > this.state.tick
      )
        continue
      const dx = -Math.sin(p.yaw) * p.travel,
        dz = -Math.cos(p.yaw) * p.travel
      if ((q.x - p.x) * dx + (q.z - p.z) * dz <= 0) continue
      this.ramAt.set(key, this.state.tick)
      if (q.ride) this.ramAt.set(q.id * 16 + p.id, this.state.tick)
      q.vx += dx * 1.2
      q.vz += dz * 1.2
      q.vy = 5
      this.damage(p, q, Math.round(Math.abs(p.travel) * 2.4), false, 'vehicle')
      p.travel *= -0.24
    }
  }
  update(p: Player, s: Seat) {
    const i = s.input,
      g = gear[p.weapon]
    if (p.delay) p.delay--
    if (p.kick) p.kick--
    if (p.reload && !--p.reload) {
      const n = Math.min(g.mag - p.ammo, p.reserve)
      p.ammo += n
      p.reserve -= n
    }
    if ((!this.state.phase || this.rules.practice) && p.weapon !== i.weapon)
      Object.assign(p, {
        weapon: i.weapon,
        ammo: gear[i.weapon].mag,
        reserve: gear[i.weapon].mag * 4,
        reload: 0,
        delay: 15,
      })
    if (!p.hp) {
      if (this.rules.mode === 'royale' || this.rules.mode === 'device') {
        p.dead = 1
        return
      }
      p.weapon = i.weapon
      if (this.diedAt.get(p.id) !== this.state.tick && !--p.dead) this.respawn(p)
      return
    }
    const busy = this.tools.act(p, i.keys)
    if (!busy && i.keys & K.Use && !(p.flags & K.Use)) this.interact(p)
    if (p.ride) this.impact(p)
    this.arena.move(p, i, this.players.values())
    if (this.state.chaos === 3 && p.y < 0.1 && this.state.tick % 32 === 0) this.damage(p, p, 5, false, 'lava')
    if (p.hp && !busy && !p.ride && i.keys & (K.Fire | K.Melee)) this.fire(p, s)
    const weapon = gear[p.weapon]
    if (
      !p.reload &&
      p.ammo < weapon.mag &&
      p.reserve &&
      this.state.chaos !== 2 &&
      (i.keys & K.Reload || !p.ammo)
    )
      p.reload = weapon.reload
  }
  step(now: number) {
    const f = this.state
    f.tick++
    for (const s of this.seats.values()) if (!s.socket && now >= s.until) this.remove(s)
    if (!this.playing.length || (this.ending && f.tick >= this.ending)) return false
    if (!this.paused && f.phase !== 2) {
      if (this.countdown && !f.phase && f.tick >= this.countdown) {
        this.countdown = 0
        if (this.rules.teamSize ? this.prepared : this.playing.length >= 2) this.start()
        else this.roster()
      }
      // Keep waiting rooms inert. Snapshots below still acknowledge input and drive the countdown.
      if (this.rules.teamSize && !f.phase) {
        // The staging screen sends no inputs/ACKs. Publish immediately on
        // changes, otherwise only refresh its clock and connection watchdog.
        const period = this.countdown ? HZ / 8 : HZ / 2
        if (!this.waitingDirty && f.tick % period !== 0) return true
        if (f.tick % SNAP_EVERY === 0) this.waitingDirty = false
        return this.publish()
      }
      if (
        f.phase === 1 &&
        !this.rules.practice &&
        !--f.time &&
        ['tdm', 'dm', 'brawl'].includes(this.rules.mode)
      )
        this.finish()
      if (this.rules.mode === 'brawl' && f.phase === 1) {
        if ((this.rules.seconds * HZ - f.time) % (45 * HZ) === 0) {
          f.chaos = randomInt(1, 6)
          this.chaosEnd = f.tick + HZ * (f.chaos === 3 ? 15 : 20)
          if (f.chaos === 2) for (const p of this.players.values()) p.reload = 0
        }
        if (f.tick >= this.chaosEnd) f.chaos = 0
      }
      for (const s of this.seats.values()) {
        if (s.spec) continue
        if (s.queue.length) s.input = s.queue.shift()!
        if (f.tick - s.last > 16) s.input.keys = 0
        this.update(this.players.get(s.id)!, s)
        if (f.phase === 2) break
      }
      if (this.rules.practice)
        for (const p of this.players.values())
          if (p.id !== 1) {
            if (p.dead && this.diedAt.get(p.id) !== this.state.tick && !--p.dead) this.respawn(p)
            else if (p.hp && !p.heldBy) this.arena.move(p, { ...idle(), yaw: Math.PI }, this.players.values())
          }
      this.projectiles()
      this.tools.advance()
      this.goals.advance(this)
      this.history.set(f.tick, new Map([...this.players].map(([id, p]) => [id, { ...p }])))
      if (this.history.size > 12) this.history.delete(this.history.keys().next().value!)
    }
    return this.publish()
  }
  private publish() {
    const f = this.state
    if (f.tick % SNAP_EVERY === 0) {
      const current = rows(this.players.values())
      // Waiting frames can be sparse. Retire by age instead of relying on
      // an exact tick occurring again 64 ticks later.
      for (const tick of this.bases.keys()) {
        if (f.tick - tick < HZ) break
        this.bases.delete(tick)
      }
      this.bases.set(f.tick, current)
      const encode = frameEncoder(f, current, this.bases)
      for (const s of this.seats.values())
        if (s.socket?.readyState === 1) {
          if (s.socket.bufferedAmount > 65536) {
            if (s.socket.bufferedAmount > 262144) s.socket.close(4008)
            continue
          }
          s.socket.send(encode(s.input.seq, s.ack))
        }
    }
    return true
  }
  free() {
    for (const s of this.seats.values()) s.socket?.close(4000)
    this.seats.clear()
    this.players.clear()
    this.arena.free()
  }
}
