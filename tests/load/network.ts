// Loopback, application-level loss and ordered delay. Does not emulate TCP retransmission.
import { LocalMotion } from '../../apps/web/src/motion.ts'
import { serve, metrics } from '../../apps/game-server/src/server.ts'
import { mapVersion, colliderHash, defaults, idle, Key as K, HZ } from '../../packages/game-config/index.ts'
import { pack, decode, message, type Frame } from '../../packages/protocol/index.ts'
import { WebSocket } from 'ws'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { Arena, type Player } from '../../packages/simulation/index.ts'
const origin = 'http://localhost'
let seed = 123
function fraction() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
// Node timers with equal deadlines can execute out of insertion order. The
// emulated link must retain WebSocket ordering even under scheduler stalls.
class OrderedLink {
  private queue: { at: number; run: () => void }[] = []
  private timer?: ReturnType<typeof setTimeout>
  deliver(at: number, run: () => void) {
    this.queue.push({ at, run })
    if (this.queue.length === 1) this.schedule()
  }
  private schedule() {
    this.timer = setTimeout(
      () => {
        while (this.queue.length && this.queue[0].at <= performance.now()) this.queue.shift()!.run()
        if (this.queue.length) this.schedule()
      },
      Math.max(0, this.queue[0].at - performance.now()),
    )
  }
  close() {
    clearTimeout(this.timer)
    this.queue = []
  }
}

async function scenario(ms: number, loss: number) {
  const down = new OrderedLink(),
    up = new OrderedLink()
  const s = await serve(0, [origin])
  const arena = new Arena()
  const ws = new WebSocket('ws://127.0.0.1:' + s.port + '/ws', { origin })
  const smoothing = new LocalMotion()
  const visualCorrections: number[] = []
  const times = new Map<number, number>(),
    history = new Map<number, Frame>(),
    errors: number[] = [],
    rtt: number[] = []
  let ack = 0,
    seq = 0,
    miss = 0,
    dropIn = 0,
    dropOut = 0,
    frames = 0,
    confirm = 0,
    sendAt = 0,
    receiveAt = 0,
    active = true,
    p: Player | undefined
  const movement = (n: number) => ({ ...idle(), seq: n, keys: (n % 120 < 60 ? K.D : K.A) | K.W, ack })
  const latency = () => ms / 2 + (fraction() - 0.5) * 24
  try {
    await once(ws, 'open')
    ws.on('message', (raw: Buffer, binary) => {
      if (!binary) {
        const m = JSON.parse(raw.toString())
        if (m.type === 'welcome') arena.parking(m.cars)
        else if (m.type === 'vehicle') arena.parking([m.car])
        return
      }
      if (fraction() < loss) {
        dropIn++
        return
      }
      receiveAt = Math.max(receiveAt, performance.now() + latency())
      down.deliver(receiveAt, () => {
        if (!active) return
        const f = decode(raw, history)
        if (!f) {
          miss++
          ack = 0
          return
        }
        frames++
        ack = f.tick
        if (f.ack > confirm && times.has(f.ack)) {
          rtt.push(performance.now() - times.get(f.ack)!)
          confirm = f.ack
        }
        const next = { ...f.players.get(1)! }
        for (let j = confirm + 1; j <= seq; j++) arena.move(next, movement(j))
        if (p) {
          errors.push(Math.hypot(next.x - p.x, next.z - p.z))
          const t = performance.now(),
            before = smoothing.sample(p, t, 0)
          smoothing.correct(p, next)
          const after = smoothing.sample(next, t, 0)
          visualCorrections.push(Math.hypot(after.x - before.x, after.z - before.z))
        }
        p = next
      })
    })
    ws.send(
      message('join', {
        ...defaults,
        name: 'network',
        action: 'quick',
        weapon: 0,
        skin: 0,
        mapVersion,
        hash: colliderHash,
      }),
    )
    await once(ws, 'message')
    const start = performance.now()
    for (let j = 1; j <= 320; j++) {
      await delay(Math.max(0, start + (j * 1000) / HZ - performance.now()))
      const input = movement(++seq)
      if (p) {
        smoothing.sample(p, performance.now(), 1 / HZ)
        smoothing.previous = { p: { ...p }, at: performance.now() }
        arena.move(p, input)
      }
      if (fraction() < loss) {
        dropOut++
        continue
      }
      times.set(seq, performance.now())
      sendAt = Math.max(sendAt, performance.now() + latency())
      const data = pack(input)
      up.deliver(sendAt, () => {
        if (active && ws.readyState === 1) ws.send(data)
      })
    }
    // Stop input, not the presentation clock. The server holds the last input for 16 ticks.
    for (let t = 0; t < 19; t++) {
      await delay(1000 / HZ)
      if (p) smoothing.sample(p, performance.now(), 1 / HZ)
    }
    assert(p && Number.isFinite(p.x) && p.z >= -30 && p.z <= 30)
    assert(
      frames > 100 && confirm > 300 && miss === 0,
      JSON.stringify({ ms, loss, frames, confirm, miss, connected: ws.readyState }),
    )
    assert.equal(
      metrics(visualCorrections).max < 0.001,
      true,
      JSON.stringify({ ms, loss, max: metrics(visualCorrections).max }),
    )
    return {
      targetRTT: ms,
      targetLoss: loss,
      frames,
      confirmed: confirm,
      miss,
      dropIn,
      dropOut,
      ackDelayP95: metrics(rtt).p95,
      correctionsOver5cm: errors.filter((n) => n > 0.05).length,
      correctionP95: metrics(errors).p95,
      maxCorrection: metrics(errors).max,
      instantVisualStepP95: metrics(visualCorrections).p95,
      instantVisualStepMax: metrics(visualCorrections).max,
    }
  } finally {
    active = false
    up.close()
    down.close()
    ws.terminate()
    arena.free()
    await s.close()
  }
}
const report = []
for (const ms of [30, 80, 150]) for (const loss of [0, 0.01, 0.03]) report.push(await scenario(ms, loss))
console.log(JSON.stringify(report, (_, v) => (typeof v === 'number' ? Math.round(v * 10000) / 10000 : v), 2))
