import { serve } from '../../apps/game-server/src/server.ts'
import { mapVersion, colliderHash, defaults, GRACE } from '../../packages/game-config/index.ts'
import { message } from '../../packages/protocol/index.ts'
import { WebSocket } from 'ws'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import assert from 'node:assert/strict'
const origin = 'http://localhost',
  s = await serve(0, [origin])
async function open(type: string, m: object) {
  const socket = new WebSocket('ws://127.0.0.1:' + s.port + '/ws', { origin })
  await once(socket, 'open')
  socket.send(message(type, m))
  const [raw] = await once(socket, 'message')
  return { socket, reply: JSON.parse(raw.toString()) }
}
const opts = {
  ...defaults,
  name: 'guest',
  action: 'create',
  private: true,
  weapon: 0,
  skin: 0,
  mapVersion,
  hash: colliderHash,
}
try {
  const memory: number[] = []
  for (let i = 0; i < 40; i++) {
    const { socket, reply } = await open('join', { ...opts, map: i % 5 })
    assert.equal(reply.type, 'welcome')
    socket.send(message('leave'))
    await once(socket, 'close')
    await sleep(42)
    assert.equal(s.rooms.size, 0)
    assert.equal(s.ws.clients.size, 0)
    if (i % 5 === 4) memory.push(process.memoryUsage().rss / 1e6)
  }
  const resume = await Promise.all(
    [5, 30, 59, 61].map(async (sec) => {
      const { socket, reply } = await open('join', opts)
      const { token, code } = reply
      socket.terminate()
      await once(socket, 'close')
      await sleep(sec * 1000)
      const result = await open('resume', { token, code })
      const ok = result.reply.type === 'welcome'
      assert.equal(ok, sec * 1000 < GRACE)
      if (ok) {
        assert.equal(result.reply.id, reply.id)
        assert.equal(s.rooms.get(code)!.players.size, 1)
        result.socket.send(message('leave'))
      } else result.socket.terminate()
      return { sec, restored: ok }
    }),
  )
  await sleep(120)
  assert.equal(s.rooms.size, 0)
  assert.equal(s.ws.clients.size, 0)
  console.log(
    JSON.stringify(
      { iterations: 40, rssMB: memory, resume, rooms: s.rooms.size, connections: s.ws.clients.size },
      null,
      2,
    ),
  )
} finally {
  await s.close()
}
