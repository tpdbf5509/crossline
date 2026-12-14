import { VERSION, gear, type Input } from '../game-config/index.ts'
import { spawn, type Player } from '../simulation/index.ts'

export function pack(i: Input) {
  const b = new DataView(new ArrayBuffer(17))
  b.setUint8(0, VERSION)
  b.setUint8(1, i.weapon)
  b.setUint32(2, i.seq)
  b.setUint32(6, i.ack)
  b.setUint8(16, i.keys >>> 16)
  b.setUint16(10, i.keys)
  b.setInt16(12, i.yaw * 5000)
  b.setInt16(14, i.pitch * 10000)
  return new Uint8Array(b.buffer)
}
function view(bytes: Uint8Array) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
}
export function unpack(bytes: Uint8Array): Input | null {
  if (bytes.length !== 17 || bytes[16] > 15 || bytes[0] !== VERSION || bytes[1] >= gear.length) return null
  const b = view(bytes),
    yaw = b.getInt16(12) / 5000,
    pitch = b.getInt16(14) / 10000
  if (Math.abs(pitch) > 1.56 || Math.abs(yaw) > Math.PI + 0.001) return null
  return {
    weapon: b.getUint8(1),
    seq: b.getUint32(2),
    ack: b.getUint32(6),
    keys: b.getUint16(10) | (b.getUint8(16) << 16),
    yaw,
    pitch,
  }
}
export type Info = { tick: number; time: number; red: number; blue: number; phase: number; chaos: number }
export type Frame = Info & { ack: number; players: Map<number, Player> }
const fields = Object.keys(spawn(0, 0)) as (keyof Player)[]
if (fields.length > 32) throw Error('snapshot mask overflow')
const factors = fields.map((f) =>
  ['x', 'y', 'z'].includes(f)
    ? 1000
    : ['yaw', 'pitch'].includes(f)
      ? 5000
      : ['vx', 'vy', 'vz', 'travel', 'lean'].includes(f)
        ? 100
        : 1,
)
export type Baseline = Map<number, Int16Array>
export function rows(players: Iterable<Player>) {
  const map: Baseline = new Map()
  for (const p of players) {
    const row = new Int16Array(fields.length)
    for (let j = 0; j < fields.length; j++) row[j] = Math.round(p[fields[j]] * factors[j])
    map.set(p.id, row)
  }
  return map
}
// header + presence mask, then changed field masks (up to 32 fields).
export function snapshot(f: Info, ack: number, now: Baseline, base?: [number, Baseline]) {
  const b = new DataView(new ArrayBuffer(26 + now.size * (5 + 2 * fields.length)))
  b.setUint8(0, VERSION)
  b.setUint32(1, f.tick)
  b.setUint32(5, ack)
  b.setUint32(9, base?.[0] ?? 0)
  b.setUint32(13, f.time)
  b.setUint16(17, f.red)
  b.setUint16(19, f.blue)
  b.setUint8(21, f.phase)
  b.setUint8(22, f.chaos)
  let presence = 0,
    off = 25
  for (const [id, row] of now) {
    presence |= 1 << id
    const old = base?.[1].get(id)
    let mask = 0
    for (let j = 0; j < row.length; j++) if (row[j] !== old?.[j]) mask |= 1 << j
    if (!mask) continue
    b.setUint8(off++, id)
    b.setUint32(off, mask)
    off += 4
    for (let j = 0; j < row.length; j++)
      if (mask & (1 << j)) {
        b.setInt16(off, row[j])
        off += 2
      }
  }
  b.setUint16(23, presence)
  return new Uint8Array(b.buffer, 0, off)
}
// A frame's delta is identical for recipients sharing a baseline. Keep the
// first packet immutable because ws may flush the socket asynchronously.
export function frameEncoder(f: Info, current: Baseline, bases: Map<number, Baseline>) {
  const packets = new Map<number, { seq: number; bytes: Uint8Array }>()
  return (seq: number, ack: number) => {
    const base = bases.get(ack)
    const key = base ? ack : 0
    const cached = packets.get(key)
    if (!cached) {
      const bytes = snapshot(f, seq, current, base ? [ack, base] : undefined)
      packets.set(key, { seq, bytes })
      return bytes
    }
    if (cached.seq === seq) return cached.bytes
    const bytes = cached.bytes.slice()
    view(bytes).setUint32(5, seq)
    return bytes
  }
}
export function decode(bytes: Uint8Array, history: Map<number, Frame>): Frame | null {
  if (bytes.length < 25 || bytes[0] !== VERSION) return null
  const b = view(bytes),
    tick = b.getUint32(1),
    base = b.getUint32(9),
    prev = history.get(base)
  if (base && !prev) return null
  const players = new Map(prev?.players),
    presence = b.getUint16(23)
  for (const id of players.keys()) if (!(presence & (1 << id))) players.delete(id)
  let off = 25
  while (off < bytes.length) {
    if (off + 5 > bytes.length) return null
    const id = b.getUint8(off++),
      mask = b.getUint32(off)
    off += 4
    const p = { ...players.get(id) } as Player
    for (let j = 0; j < fields.length; j++)
      if (mask & (1 << j)) {
        if (off + 2 > bytes.length) return null
        p[fields[j]] = b.getInt16(off) / factors[j]
        off += 2
      }
    players.set(id, p)
  }
  const frame = {
    tick,
    ack: b.getUint32(5),
    time: b.getUint32(13),
    red: b.getUint16(17),
    blue: b.getUint16(19),
    phase: b.getUint8(21),
    chaos: b.getUint8(22),
    players,
  }
  history.set(tick, frame)
  if (history.size > 64) history.delete(history.keys().next().value!)
  return frame
}
export const message = (type: string, data: object = {}) => JSON.stringify({ ...data, type, v: VERSION })
