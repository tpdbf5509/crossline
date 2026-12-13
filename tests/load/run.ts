import { fork } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import WebSocket from 'ws'
import { defaults, colliderHash, mapVersion, HZ, Key as K } from '../../packages/game-config/index.ts'
import { pack, decode, message, type Frame } from '../../packages/protocol/index.ts'
import { metrics } from '../../apps/game-server/src/server.ts'
import assert from 'node:assert/strict'
const users = Number(process.argv[2] || 20),
  seconds = Number(process.argv[3] || 30)
assert(users >= 1 && users <= 20 && seconds > 0 && seconds <= 1800)
const worker = fork(
  new URL('./worker.ts', import.meta.url),
  process.argv.filter((arg) => arg === '--profile' || arg === '--warm'),
  { execArgv: ['--import', 'tsx'] },
)
const sockets: WebSocket[] = [],
  rtt: number[] = [],
  jitter: number[] = []
let received = 0,
  sent = 0,
  bad = 0,
  frames = 0,
  disconnected = 0
const timers: NodeJS.Timeout[] = []
try {
  const [{ port }] = await once(worker, 'message')
  await Promise.all(
    Array.from(
      { length: users },
      (_, j) =>
        new Promise<void>((resolve, reject) => {
          const ws = new WebSocket('ws://127.0.0.1:' + port + '/ws', { origin: 'http://localhost' })
          sockets.push(ws)
          let ack = 0,
            seq = 0,
            id = 0,
            last = 0
          const history = new Map<number, Frame>()
          ws.on('error', reject)
          ws.on('close', () => disconnected++)
          ws.on('open', () =>
            ws.send(
              message('join', {
                ...defaults,
                action: 'quick',
                name: 'load' + j,
                weapon: j % 5 === 4 ? 6 : 0,
                skin: 0,
                mapVersion,
                hash: colliderHash,
              }),
            ),
          )
          ws.on('message', (raw: Buffer, binary) => {
            received += raw.length
            if (binary) {
              const f = decode(raw, history)
              if (!f || !f.players.has(id)) {
                bad++
                ack = 0
                return
              }
              frames++
              ack = f.tick
            } else {
              const m = JSON.parse(raw.toString())
              if (m.type === 'error') {
                bad++
                reject(Error(m.reason))
              }
              if (m.type === 'pong') {
                const t = performance.now() - m.t
                if (last) jitter.push(Math.abs(last - t))
                last = t
                rtt.push(t)
              }
              if (m.type === 'welcome') {
                id = m.id
                let next = performance.now()
                const run = () => {
                  if (ws.readyState !== 1) return
                  const t = seq / HZ
                  let k =
                    id === 1 || id === 2
                      ? K.Fire | K.Ads
                      : K.Fire |
                        K.Ads |
                        (t % 8 < 4 ? K.W : K.S) |
                        (t % 4 < 2 ? K.D : K.A) |
                        (seq % 120 === 0 ? K.Jump : 0)
                  if (seconds > 420 && id > 2 && seq % (id % 5 ? 800 : 22000) >= 4) k &= ~K.Fire
                  const packet = pack({
                    seq: ++seq,
                    keys: k,
                    yaw:
                      (id % 2 ? 0 : 3) +
                      (id === 1 || id === 2 ? (id % 2 ? 0 : Math.PI - 3) : 0.1 * Math.sin(t + j)),
                    pitch: id === 1 || id === 2 ? -0.012 : -0.04,
                    weapon: j % 5 === 4 ? 6 : 0,
                    ack,
                  })
                  ws.send(packet)
                  sent += packet.length
                  if (seq % 32 === 0) {
                    const ping = message('ping', { t: performance.now() })
                    ws.send(ping)
                    sent += ping.length
                  }
                  next += 1000 / HZ
                  timers[j] = setTimeout(run, Math.max(0, next - performance.now()))
                }
                run()
                resolve()
              }
            }
          })
        }),
    ),
  )
  worker.send({ seconds })
  await Promise.race([
    sleep(seconds * 1000, undefined, { ref: false }),
    once(worker, 'exit').then(() => {
      throw Error('worker stopped early')
    }),
  ])
  timers.forEach(clearTimeout)
  worker.send('stats')
  const [report] = await once(worker, 'message')
  console.log(
    JSON.stringify(
      {
        users,
        seconds,
        frames,
        bad,
        disconnected,
        rx: received / users / seconds,
        tx: sent / users / seconds,
        rtt: metrics(rtt),
        jitter: metrics(jitter),
        ...report,
      },
      (_, x) => (typeof x === 'number' ? Math.round(x * 10000) / 10000 : x),
      2,
    ),
  )
  assert.equal(report.rooms, Math.ceil(users / 10))
  assert.equal(report.connections, users)
  assert.equal(bad + disconnected, 0)
  assert(frames > users * seconds * 26)
} finally {
  timers.forEach(clearTimeout)
  sockets.forEach((s) => s.terminate())
  if (worker.connected) worker.kill()
}
