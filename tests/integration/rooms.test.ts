import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import WebSocket from 'ws'
import { warmup } from '../../apps/game-server/src/warmup.ts'
import { serve } from '../../apps/game-server/src/server.ts'
import { colliderHash, mapVersion, defaults, Key as K, idle } from '../../packages/game-config/index.ts'
import { message, pack, decode, type Frame } from '../../packages/protocol/index.ts'
const origin = 'http://localhost'
const join = {
  ...defaults,
  hash: colliderHash,
  mapVersion,
  name: '테스트',
  action: 'quick',
  skin: 0,
  weapon: 0,
}
async function until(fn: () => unknown, timeout = 3500) {
  const end = Date.now() + timeout
  while (!fn()) {
    assert(Date.now() < end, '응답 시간 초과')
    await sleep(15)
  }
}
async function client(port: number) {
  const ws = new WebSocket('ws://127.0.0.1:' + port + '/ws', { origin })
  const events: Record<string, any> = {},
    frames = new Map<number, Frame>()
  let last: Frame | undefined
  ws.on('message', (raw: Buffer, binary) => {
    if (!binary) {
      const m = JSON.parse(raw.toString())
      events[m.type] = m
    } else {
      const f = decode(raw, frames)
      assert(f)
      last = f
    }
  })
  await once(ws, 'open')
  return {
    ws,
    events,
    get frame() {
      return last
    },
    send: (type: string, data = {}) => ws.send(message(type, data)),
  }
}
test('starting after physics warmup has no registered matches, clients or elapsed match ticks', async () => {
  await warmup()
  const s = await serve(0, [origin])
  try {
    assert.equal(s.rooms.size, 0)
    assert.equal(s.stats().connections, 0)
    assert.equal(s.stats().ticks, 0)
    const c = await client(s.port)
    c.send('join', { ...join, action: 'practice', map: 0, weather: 0 })
    await until(() => c.frame)
    assert.equal(c.frame!.players.size, 6)
    assert.equal(c.frame!.players.get(1)!.z, 24)
    assert.equal(c.frame!.red + c.frame!.blue, 0)
    c.send('leave')
    await until(() => s.rooms.size === 0)
  } finally {
    await s.close()
  }
})

test('private code, readiness, director, isolation, chat, reconnect and rejected forged commands', async () => {
  const s = await serve(0, [origin])
  try {
    const a = await client(s.port),
      b = await client(s.port),
      spec = await client(s.port)
    a.send('join', { ...join, action: 'create', private: true })
    await until(() => a.events.welcome)
    const { code, token } = a.events.welcome
    b.send('list')
    await until(() => b.events.list)
    assert.deepEqual(b.events.list.rooms, [])
    b.send('join', { ...join, action: 'code', code: 'NOTHERE' })
    await until(() => b.events.error)
    b.send('join', { ...join, action: 'code', code })
    await until(() => b.events.welcome)
    spec.send('join', { ...join, action: 'code', code, spec: true })
    await until(() => spec.events.welcome)
    const room = s.rooms.get(code)!
    spec.send('start')
    b.send('ready')
    await until(() => a.events.roster.seats[1].ready)
    assert.equal(room.state.phase, 0)
    a.send('director', { target: spec.events.welcome.id })
    await until(() => spec.events.roster.director !== 0)
    spec.send('start')
    await until(() => a.events.start)
    assert.equal(room.players.size, 2)
    b.send('chat', { text: '<b>test</b>', team: true })
    await sleep(80)
    assert(!a.events.chat)
    assert.equal(b.events.chat.text, '<b>test</b>')
    b.send('chat', { text: 'spam' })
    b.send('reward', { coins: 100 })
    b.ws.send(new Uint8Array(3))
    await until(() => b.events.error.reason === '올바르지 않은 입력')
    assert.equal(room.state.blue, 0)
    a.ws.terminate()
    await until(() => !room.seats.get(1)?.socket)
    const c = await client(s.port)
    c.send('resume', { code, token })
    await until(() => c.frame)
    assert.equal(c.events.welcome.id, 1)
    assert.notEqual(c.events.welcome.token, token)
    assert.equal(room.players.size, 2)
    const d = await client(s.port)
    d.send('resume', { code, token })
    await until(() => d.events.error)
    c.send('leave')
    b.send('leave')
    await until(() => !s.rooms.size)
  } finally {
    await s.close()
  }
})
test('ten sockets, balanced 5v5 TDM, score limit, synchronized results', async () => {
  const s = await serve(0, [origin])
  const list: Awaited<ReturnType<typeof client>>[] = []
  let timer: NodeJS.Timeout | undefined
  try {
    for (let n = 0; n < 10; n++) {
      const c = await client(s.port)
      list.push(c)
      c.send('join', { ...join, name: 'P' + n, limit: 5, weapon: 2 })
      await until(() => c.events.welcome)
    }
    await until(() => list.every((c) => c.frame?.players.size === 10))
    const room = [...s.rooms.values()][0]
    assert.equal(room.state.phase, 1)
    assert.equal([...room.players.values()].filter((p) => p.team).length, 5)
    // Five players fire along their own lane. Only the center lane is clear.
    let seq = 0
    timer = setInterval(() => {
      seq++
      for (const c of list)
        if (c.ws.readyState === 1) {
          const id = c.events.welcome.id
          c.ws.send(
            pack({
              ...idle(),
              weapon: 2,
              seq,
              keys: id % 2 ? K.Fire | K.Ads : 0,
              ack: c.frame!.tick,
              yaw: id % 2 ? 0 : Math.PI,
            }),
          )
        }
    }, 25)
    await until(() => list.every((c) => c.events.result), 45000)
    const result = list[0].events.result
    for (const c of list) assert.deepEqual(c.events.result, result)
    assert.equal(result.blue, 5)
    assert.equal(result.red, 0)
    assert.equal(result.stats.length, 10)
    assert.equal(
      result.stats.reduce((a: number, p: { deaths: number }) => a + p.deaths, 0),
      5,
    )
  } finally {
    clearInterval(timer)
    await s.close()
  }
})
test('upgrade rejects an unlisted origin, static root denies environment paths', async () => {
  const s = await serve(0, [origin])
  try {
    const ws = new WebSocket('ws://127.0.0.1:' + s.port + '/ws', { origin: 'https://example.invalid' })
    const [error] = await once(ws, 'error')
    assert.match(error.message, /403/)
    const res = await fetch('http://127.0.0.1:' + s.port + '/.env')
    assert.equal(res.status, 404)
  } finally {
    await s.close()
  }
})
test('party leader starts code handoff to same private match', async () => {
  const s = await serve(0, [origin])
  try {
    const host = await client(s.port),
      guest = await client(s.port)
    host.send('party', { create: true, name: 'a', skin: 1 })
    await until(() => host.events.party)
    guest.send('party', { code: host.events.party.code, name: 'b', skin: 2 })
    await until(() => guest.events.party)
    assert.equal(guest.events.party.index, 1)
    guest.send('join', join)
    await until(() => guest.events.error)
    host.send('join', { ...join, action: 'create', private: true })
    await until(() => guest.events.launch)
    guest.send('join', { ...join, action: 'code', code: guest.events.launch.code })
    await until(() => guest.events.welcome)
    assert.equal(host.events.welcome.code, guest.events.welcome.code)
    assert.equal(s.rooms.size, 1)
  } finally {
    await s.close()
  }
})

test('a failed bind releases its heartbeat and leaves the running game server intact', async () => {
  const first = await serve(0, [origin])
  try {
    await assert.rejects(serve(first.port, [origin]), { code: 'EADDRINUSE' })
    const res = await fetch('http://127.0.0.1:' + first.port + '/')
    assert.equal(res.status, 200)
  } finally {
    await first.close()
  }
})

test('practice honors an allowed arena and weather and rejects invalid maps', async () => {
  const s = await serve(0, [origin])
  try {
    const c = await client(s.port)
    c.send('join', { ...join, action: 'practice', map: 5, weather: 3 })
    await until(() => c.events.error)
    assert.equal(s.rooms.size, 0)
    c.send('join', { ...join, action: 'practice', map: 2, weather: 3 })
    await until(() => c.frame)
    const rules = c.events.welcome.rules
    assert.equal(rules.map, 2)
    assert.equal(rules.weather, 3)
    assert(rules.practice && rules.private)
    assert.equal(c.frame!.players.size, 6)
    c.send('leave')
    await until(() => !s.rooms.size)
  } finally {
    await s.close()
  }
})
