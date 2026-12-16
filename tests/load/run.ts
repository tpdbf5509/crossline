import { gateway, webOrigin } from './gateway.ts'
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
const balance = process.argv.includes('--balance')
const shots = { sniper: 0, shotgun: 0 }
const auth = process.argv.includes('--auth')
if (auth)
  assert(
    process.argv.includes('--gateway') && process.argv.includes('--round'),
    'Use --auth with --gateway --round',
  )
const worker = fork(
  new URL('./worker.ts', import.meta.url),
  process.argv.filter(
    (arg) => arg === '--auth' || arg === '--profile' || arg === '--warm' || arg === '--gateway',
  ),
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
const fullRound = process.argv.includes('--round')
const custom = process.argv.includes('--custom') || fullRound
if (custom) assert(users === 4 || users === 10 || users === 20)
if (fullRound) assert(seconds === 60)
let finish!: () => void
const finished = new Promise<void>((resolve) => {
  finish = resolve
})
const results = new Map<number, string>()
const invites = Array.from({ length: Math.ceil(users / 10) }, () => {
  let resolve!: (value: string) => void
  const promise = new Promise<string>((done) => {
    resolve = done
  })
  return { promise, resolve }
})

let proxy: Awaited<ReturnType<typeof gateway>> | undefined
try {
  const stopped = once(worker, 'exit').then(() => {
    throw Error('worker stopped early')
  })
  const [{ port, sessions }] = await Promise.race([once(worker, 'message'), stopped])
  if (process.argv.includes('--gateway')) proxy = await gateway(port)
  const deadline = custom
    ? setTimeout(() => {
        throw Error('custom lobby timeout')
      }, 20000)
    : undefined
  await Promise.all(
    Array.from(
      { length: users },
      (_, j) =>
        new Promise<void>((resolve, reject) => {
          const ws = proxy
            ? new WebSocket(proxy.url, { origin: webOrigin, ca: proxy.ca })
            : new WebSocket('ws://127.0.0.1:' + port + '/ws', { origin: 'http://localhost' })
          sockets.push(ws)
          let ack = 0,
            seq = 0,
            id = 0,
            last = 0
          const history = new Map<number, Frame>()
          ws.on('error', reject)
          ws.on('close', () => disconnected++)
          const leader = j % 10 === 0
          const weapon = balance ? (j % 5 < 2 ? 2 : 3) : j % 5 === 4 ? 6 : 0
          const invite = invites[Math.floor(j / 10)]
          let requested = false
          ws.on('open', () => {
            if (auth) ws.send(message('auth', { name: 'load' + j, token: sessions[j].initial }))
            else void joinGame()
          })
          async function joinGame() {
            const join = custom
              ? leader
                ? {
                    action: 'create',
                    private: true,
                    teamSize: users === 4 ? 2 : 5,
                    seconds: fullRound ? 60 : defaults.seconds,
                  }
                : { action: 'code', code: await invite.promise }
              : { action: 'quick' }
            ws.send(
              message('join', {
                ...defaults,
                ...join,
                name: 'load' + j,
                weapon,
                skin: 0,
                mapVersion,
                hash: colliderHash,
              }),
            )
          }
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
              if (balance && m.type === 'shot' && m.from === id) {
                assert.equal(m.weapon, weapon)
                shots[weapon === 2 ? 'sniper' : 'shotgun']++
              }
              if (auth && m.type === 'authorized') void joinGame()
              if (auth && m.type === 'renewSession') {
                const renewal = message('renew', { token: sessions[j].next })
                sent += renewal.length
                ws.send(renewal)
              }
              if (m.type === 'result') {
                results.set(j, JSON.stringify(m))
                if (results.size === users) finish()
              }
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
                if (custom) {
                  if (leader) invite.resolve(m.code)
                  else ws.send(message('ready'))
                }
              }
              if (custom && leader && m.type === 'roster' && m.prepared && !requested) {
                requested = true
                ws.send(message('start'))
              }
              if (m.type === (custom ? 'start' : 'welcome')) {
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
                    weapon,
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
  clearTimeout(deadline)
  if (custom) {
    received = sent = frames = 0
    rtt.length = jitter.length = 0
  }
  worker.send({ seconds })
  await Promise.race([
    ...(fullRound ? [finished] : []),
    sleep((seconds + (fullRound ? 30 : 0)) * 1000, undefined, { ref: false }),
    stopped,
  ])
  timers.forEach(clearTimeout)
  worker.send('stats')
  const [report] = await Promise.race([once(worker, 'message'), stopped])
  if (fullRound && results.size !== users)
    console.error('round timeout', {
      duration: report.duration,
      hz: report.hz,
      ticks: report.ticks,
      results: results.size,
      bad,
      disconnected,
    })
  if (fullRound) {
    assert.equal(results.size, users)
    for (let j = 0; j < users; j++) {
      assert(results.get(j) === results.get(Math.floor(j / 10) * 10), 'inconsistent room result')
      assert.equal(JSON.parse(results.get(j)!).stats.length, Math.min(users, 10))
    }
  }
  if (auth)
    assert.deepEqual(report.localAuth, {
      renewals: users,
      expiredSessions: 0,
      rejectedSessions: 0,
      storageFailures: 0,
      matches: Math.ceil(users / 10),
      players: users,
      rewards: 0,
      settlements: 0,
    })
  console.log(
    JSON.stringify(
      {
        users,
        gateway: !!proxy,
        custom,
        fullRound,
        synchronizedResults: results.size,
        shots: balance ? shots : undefined,
        seconds,
        frames,
        bad,
        disconnected,
        rx: received / users / report.duration,
        tx: sent / users / report.duration,
        rtt: metrics(rtt),
        jitter: metrics(jitter),
        ...report,
      },
      (_, x) => (typeof x === 'number' ? Math.round(x * 10000) / 10000 : x),
      2,
    ),
  )
  if (balance && users >= 3 && fullRound) assert(shots.sniper && shots.shotgun)
  assert.equal(report.rooms, Math.ceil(users / 10))
  assert.equal(report.connections, users)
  assert.equal(bad + disconnected, 0)
  assert(frames > users * report.duration * 26)
} finally {
  timers.forEach(clearTimeout)
  sockets.forEach((s) => s.terminate())
  if (worker.connected) worker.kill()
  await proxy?.close()
}
