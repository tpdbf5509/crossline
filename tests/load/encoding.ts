import { ready, spawn } from '../../packages/simulation/index.ts'
import { frameEncoder, rows, snapshot } from '../../packages/protocol/index.ts'
import assert from 'node:assert/strict'
await ready
const players = Array.from({ length: 10 }, (_, j) => spawn(j + 1, j % 2))
const first = rows(players)
for (const p of players) {
  p.x += 1
  p.yaw += 0.5
  p.z -= 0.18
}
const next = rows(players)
for (const p of players) {
  p.y += 0.3
  p.yaw -= 0.1
}
const current = rows(players)
const frame = { tick: 6, time: 100, red: 0, blue: 0, phase: 1, chaos: 0 }
const bases = new Map([
  [2, first],
  [4, next],
])
function bench(shared: boolean, frames: number) {
  const start = performance.now()
  let sum = 0
  for (let i = 0; i < frames; i++) {
    const encode = shared ? frameEncoder(frame, current, bases) : null
    for (let j = 0; j < 10; j++) {
      const seq = i * 10 + j
      const base = j < 3 ? 2 : 4
      const packet = encode ? encode(seq, base) : snapshot(frame, seq, current, [base, bases.get(base)!])
      sum += packet.length + packet[8]
    }
  }
  return { ms: performance.now() - start, sum }
}
bench(false, 200)
bench(true, 200)
const frames = 2000
const direct: number[] = [],
  shared: number[] = []
for (let i = 0; i < 7; i++) {
  const a = bench(!!(i % 2), frames)
  const b = bench(!(i % 2), frames)
  assert.equal(a.sum, b.sum)
  direct.push((i % 2 ? b : a).ms)
  shared.push((i % 2 ? a : b).ms)
}
const median = (a: number[]) => [...a].sort((x, y) => x - y)[3]
console.log(
  JSON.stringify(
    {
      frames,
      players: players.length,
      baselines: bases.size,
      direct,
      shared,
      medianMs: { direct: median(direct), shared: median(shared) },
    },
    null,
    2,
  ),
)
