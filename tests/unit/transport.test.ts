import assert from 'node:assert/strict'
import test from 'node:test'
import { defaults, HZ, SNAP_EVERY } from '../../packages/game-config/index.ts'
import { frameEncoder, rows, snapshot } from '../../packages/protocol/index.ts'
import { ready, spawn } from '../../packages/simulation/index.ts'
import { Room } from '../../apps/game-server/src/room.ts'

await ready
test('v4 frame reuse keeps per-peer input ACKs, baseline fallback and queued bytes intact', () => {
  const f = { tick: 10, time: 125, phase: 1, chaos: 0, red: 0, blue: 0 }
  const a = spawn(1, 0),
    b = spawn(2, 1)
  const before = rows([a, b])
  a.x += 0.5
  const after = rows([a])
  const encode = frameEncoder(f, after, new Map([[8, before]]))
  const first = encode(661, 8)
  assert.equal(first, encode(661, 8))
  for (const seq of [662, 0, 65537, 0xffffffff]) {
    assert.deepEqual(encode(seq, 8), snapshot(f, seq, after, [8, before]))
    assert.deepEqual(encode(seq, 6), snapshot(f, seq, after))
    assert.deepEqual(encode(seq, 0), snapshot(f, seq, after))
  }
  assert.deepEqual(first, snapshot(f, 661, after, [8, before]))
})
test('staging refreshes on change, expires sparse baselines and restores active 32 Hz', () => {
  const room = new Room('test', { ...defaults, private: true, practice: false, teamSize: 2 })
  let sent = 0
  try {
    const seats = Array.from({ length: 4 }, (_, i) =>
      room.join(
        {
          readyState: 1,
          bufferedAmount: 0,
          send(data) {
            if (i === 0 && typeof data !== 'string') sent++
          },
          close() {},
        },
        'p' + i,
        0,
        0,
      ),
    )
    const advance = (ticks: number) => {
      for (let n = 0; n < ticks; n++) room.step(performance.now())
    }
    advance(HZ * 10)
    assert.equal(sent, 21)
    assert(room.bases.size <= 2)
    for (const s of seats.slice(1)) room.control(s, 'ready', 0)
    advance(2)
    assert.equal(sent, 22)
    room.control(seats[0], 'start', 0)
    advance(HZ * 5)
    assert.equal(room.state.phase, 1)
    const count = sent
    advance(HZ)
    assert.equal(sent - count, HZ / SNAP_EVERY)
    assert.equal(room.bases.size, HZ / SNAP_EVERY)
  } finally {
    room.free()
  }
})
