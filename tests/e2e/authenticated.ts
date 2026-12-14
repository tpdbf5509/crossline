import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import { request } from 'node:https'
import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { localIdentity } from './identity.ts'
import { verifyDatabase, verifyIssuer } from '../../apps/game-server/src/preflight.ts'
import { serve } from '../../apps/game-server/src/server.ts'
import { message } from '../../packages/protocol/index.ts'
import { defaults, colliderHash, mapVersion } from '../../packages/game-config/index.ts'
import { gateway, webOrigin as origin } from '../load/gateway.ts'

const fetchLocal = globalThis.fetch
const identity = await localIdentity()
const { sign, db } = identity
const tls = process.argv.includes('--gateway')
const server = await serve(0, [origin], { serveWeb: false, tlsProxy: tls })
let proxy: Awaited<ReturnType<typeof gateway>> | undefined
const sockets = new Set<WebSocket>()
async function wait(condition: () => unknown, label: string, ms = 3500) {
  const end = performance.now() + ms
  while (!condition()) {
    assert(performance.now() < end, label)
    await sleep(15)
  }
}
async function peer(i: number, ttl = 600) {
  const socket = new WebSocket(proxy?.url ?? 'ws://127.0.0.1:' + server.port + '/ws', {
    origin,
    ca: proxy?.ca,
  })
  sockets.add(socket)
  const events: Record<string, any> = {}
  let frames = 0
  socket.on('message', (data, binary) => {
    if (binary) {
      frames++
      return
    }
    const m = JSON.parse(data.toString())
    events[m.type] = m
  })
  socket.on('close', (code) => {
    events.closed = code
  })
  const send = (type: string, fields = {}) => socket.send(message(type, fields))
  await once(socket, 'open')
  const name = '선수' + i
  const token = await sign(i, ttl)
  send('auth', { token, name })
  await wait(() => events.authorized || events.closed, 'authorization')
  return {
    socket,
    events,
    send,
    token,
    get frames() {
      return frames
    },
    join: (code?: string) =>
      send('join', {
        ...defaults,
        mapVersion,
        hash: colliderHash,
        weapon: 0,
        skin: 1,
        name,
        ...(code ? { code, action: 'code' } : { action: 'create', teamSize: 2, private: true }),
      }),
  }
}
async function account(token: string) {
  const headers = { Origin: origin, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
  const body = JSON.stringify({ action: 'account', coins: 100000 })
  if (!proxy) {
    const res = await fetchLocal('http://127.0.0.1:' + server.port + '/api/account', {
      method: 'POST',
      headers,
      body,
    })
    return { status: res.status, body: await res.text() }
  }
  return new Promise<{ status: number | undefined; body: string }>((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port: new URL(proxy!.url).port,
        ca: proxy!.ca,
        agent: false,
        method: 'POST',
        path: '/api/account',
        headers,
      },
      (res) => {
        let text = ''
        res.on('data', (chunk) => (text += chunk))
        res.on('end', () => resolve({ status: res.statusCode, body: text }))
      },
    )
    req.on('error', reject)
    req.end(body)
  })
}
try {
  await verifyIssuer(identity.url)
  await verifyDatabase(db)
  await db.exec('reset role; grant update(coins) on arena.wallets to authenticated; set role service_role')
  await assert.rejects(verifyDatabase(db), /schema/)
  await db.exec('reset role; revoke update(coins) on arena.wallets from authenticated; set role service_role')
  await verifyDatabase(db)
  if (tls) proxy = await gateway(server.port)
  const expired = await peer(8, -1)
  assert.equal(expired.events.closed, 4003)
  const idle = await peer(7, 2)
  idle.send('party', { create: true, name: '파티', skin: 1 })
  await wait(() => idle.events.party, 'party')
  await wait(() => idle.events.closed, 'idle socket should expire')
  assert.equal(idle.events.closed, 4002)
  for (const index of [1, 20, 0]) {
    const p = await peer(0, 5)
    await wait(() => p.events.renewSession, 'server renewal notice')
    p.send('renew', { token: index === 0 ? p.token : await sign(index) })
    await wait(() => p.events.closed, 'changed uid, sid or stale token rejected')
    assert.equal(p.events.closed, 4003)
  }
  // The JWT remains correctly signed but the underlying login has been revoked.
  const revoked = await peer(9, 30)
  await wait(() => revoked.events.renewSession, 'revocation challenge')
  await db.exec('reset role')
  try {
    await db.query('update auth.sessions set not_after=now() where id=$1', [identity.users[9].sid])
  } finally {
    await db.exec('set role service_role')
  }
  revoked.send('renew', { token: await sign(9) })
  await wait(() => revoked.events.closed, 'revoked session rejected')
  assert.equal(revoked.events.closed, 4003)
  assert.equal((await account(revoked.token)).status, 401)
  const host = await peer(0, 5)
  host.join()
  await wait(() => host.events.welcome && host.events.renewSession, 'host renewal')
  const { code, token, id } = host.events.welcome
  const room = server.rooms.get(code)!
  const first = room.seats.get(id)!.socket
  host.send('renew', { token: await sign(0) })
  await wait(() => host.events.renewed, 'valid renewal')
  const dup = await peer(0)
  dup.join(code)
  await wait(() => dup.events.error, 'duplicate seat')
  dup.socket.close()
  const peers = [host]
  for (const i of [1, 2, 3]) {
    const p = await peer(i)
    p.join(code)
    await wait(() => p.events.welcome, 'invite')
    p.send('ready')
    peers.push(p)
  }
  await wait(() => room.prepared, 'ready')
  host.send('start')
  await wait(() => room.state.phase === 1, 'countdown', 7000)
  assert(room.seats.get(id)?.socket === first && host.frames > 0 && room.host === id)
  assert.equal(server.status().reserved, 0)
  host.socket.terminate()
  await wait(() => server.status().reserved === 1, 'reservation')
  const thief = await peer(10)
  thief.send('resume', { code, token })
  await wait(() => thief.events.error, 'wrong account rejected')
  assert.equal(server.status().reserved, 1)
  const back = await peer(0)
  back.send('resume', { code, token })
  await wait(() => back.events.welcome, 'resume')
  assert(back.events.welcome.id === id && back.events.welcome.token !== token)
  assert.equal(server.status().reserved, 0)
  assert.notEqual(room.host, id)
  peers[0] = back
  room.state.time = 2
  await wait(() => peers.every((p) => p.events.result), 'results')
  const count = async (table: string) =>
    (await db.query<{ n: number }>('select count(*)::int n from arena.' + table)).rows[0].n
  await wait(() => !server.status().pendingResults, 'result persistence')
  assert.equal(server.status().storageFailures, 0)
  assert.equal(await count('matches'), 1)
  assert.equal(await count('match_players'), 4)
  assert.equal(await count('currency_ledger'), 0)
  assert.equal(await count('match_settlements'), 0)
  assert.equal((await account(expired.token)).status, 401)
  const result = await account(back.token)
  assert.equal(result.status, 200)
  const data = JSON.parse(result.body)
  assert.equal(data.history.length, 1)
  assert(data.history[0].match_id === room.matchId && data.history[0].others.length === 3)
  assert.equal(Number(data.profile.coins), 0)
  assert.equal(data.profile.display_name, '선수0')
  assert.equal(server.status().renewals, 1)
  assert.equal(server.status().expiredSessions, 1)
  await wait(() => server.status().rejectedSessions === 5, 'rejection count')
  console.log(
    'PASS',
    tls ? 'HTTPS/WSS' : 'loopback',
    'local ES256 + PGlite, preflight and unsafe grant rejection, expiry, renewal, identity binding, 2v2, host transfer, resume, private result and account',
  )
} finally {
  for (const socket of sockets) socket.terminate()
  await server.close()
  await proxy?.close()
  await identity.close()
}
