// Run against an extracted, npm ci-installed server release, never the checkout.
import { spawn, spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { gateway, webOrigin } from '../load/gateway.ts'
import { defaults, colliderHash, mapVersion, VERSION } from '../../packages/game-config/index.ts'
import { message } from '../../packages/protocol/index.ts'

assert(process.argv[2], 'Pass the extracted CROSSLINE server directory')
const cwd = resolve(process.argv[2])
const pkg = JSON.parse(await readFile(resolve(cwd, 'package.json'), 'utf8'))
assert.equal(pkg.name, 'crossline-dedicated')
const check = spawnSync(
  process.execPath,
  ['--experimental-transform-types', 'apps/game-server/src/main.ts', '--dedicated', '--check'],
  { cwd, env: {}, timeout: 10000, encoding: 'utf8' },
)
assert.equal(check.status, 1)
assert(check.stderr.includes('"stage":"environment"') && !check.stdout.includes('listening'))
const probe = createServer()
probe.listen(0, '127.0.0.1')
await once(probe, 'listening')
const port = (probe.address() as import('node:net').AddressInfo).port
await new Promise<void>((done) => probe.close(() => done()))
const child = spawn(
  process.execPath,
  ['--experimental-transform-types', 'apps/game-server/src/main.ts', '--dedicated'],
  {
    cwd,
    env: { SERVER_PORT: String(port), ALLOWED_ORIGINS: webOrigin, TLS_PROXY: '1', LOG_INTERVAL_SECONDS: '5' },
    stdio: ['ignore', 'pipe', 'ignore'],
  },
)
const stopped = once(child, 'exit')
let output = ''
child.stdout.on('data', (data) => (output += data))
async function wait(fn: () => unknown, limit = 12000) {
  const end = performance.now() + limit
  while (!fn()) {
    assert(child.exitCode === null && performance.now() < end, 'release test timeout or unexpected shutdown')
    await sleep(25)
  }
}
let proxy: Awaited<ReturnType<typeof gateway>> | undefined
const sockets = new Set<WebSocket>()
async function peer(type: string, options: object) {
  const ws = new WebSocket(proxy!.url, { origin: webOrigin, ca: proxy!.ca })
  sockets.add(ws)
  const state: Record<string, any> = {}
  ws.on('message', (data, binary) => {
    if (binary) return
    const event = JSON.parse(data.toString())
    state[event.type] = event
  })
  await once(ws, 'open')
  ws.send(message(type, options))
  await wait(() => state.welcome)
  assert.equal(state.welcome.v, VERSION)
  return { ws, state }
}
try {
  await wait(() => output.includes('"listening"'))
  proxy = await gateway(port)
  const join = { ...defaults, skin: 0, weapon: 0, hash: colliderHash, mapVersion }
  const owner = await peer('join', { ...join, name: 'host', action: 'create', private: true, teamSize: 2 })
  const { code, token } = owner.state.welcome
  const guests: Awaited<ReturnType<typeof peer>>[] = []
  for (let i = 0; i < 3; i++)
    guests.push(await peer('join', { ...join, name: 'player' + i, action: 'code', code }))
  for (const guest of guests) guest.ws.send(message('ready'))
  await wait(() => owner.state.roster?.prepared)
  owner.ws.send(message('start'))
  await wait(() => guests.every((p) => p.state.start))
  owner.ws.terminate()
  await wait(() => guests[0].state.roster.host === 2)
  const resumed = await peer('resume', { code, token })
  await wait(() => resumed.state.roster?.phase === 1)
  assert.equal(resumed.state.welcome.id, 1)
  assert(resumed.state.welcome.token !== token)
  assert.equal(resumed.state.roster.host, 2)
  assert.equal(resumed.state.roster.seats.length, 4)
  assert(guests.every((p) => !p.state.error))
  await wait(() => output.includes('"game_status"'))
  const stats = output
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
    .find((item) => item.event === 'game_status')
  assert(
    Number.isFinite(stats.meanTickMs) &&
      Number.isFinite(stats.maxTickMs) &&
      Number.isInteger(stats.slowTicks),
  )
} finally {
  for (const ws of sockets) ws.terminate()
  child.kill('SIGTERM')
  await proxy?.close()
  assert.equal((await stopped)[0], 0)
}
assert(output.includes('"stopped"'))
console.log(
  'PASS standalone package',
  pkg.version,
  'WSS 2v2, host handoff, reconnect, interval timing and clean shutdown',
)
