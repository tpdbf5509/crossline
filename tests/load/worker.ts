import { webOrigin } from './gateway.ts'
import { serve } from '../../apps/game-server/src/server.ts'
let warmupMs: number | undefined
if (process.argv.includes('--warm')) {
  const { warmup } = await import('../../apps/game-server/src/warmup.ts')
  const at = performance.now()
  await warmup()
  warmupMs = performance.now() - at
}
const report = process.argv.includes('--profile') ? (await import('./profile.ts')).profileTicks() : null
const tls = process.argv.includes('--gateway')
const s = await serve(0, [tls ? webOrigin : 'http://localhost'], { serveWeb: false, tlsProxy: tls })
let cpu = process.cpuUsage(),
  start = performance.now(),
  ticks = 0
const memory: number[] = []
const watch = setInterval(() => {
  const mb = process.memoryUsage().rss / 1e6
  memory.push(mb)
  if (memory.length % 5 === 0) console.error('elapsed', memory.length * 30, 'RSS MB', Math.round(mb))
  if (mb > 1600) {
    console.error('Memory guard reached')
    process.exit(1)
  }
}, 30000)
process.send!({ port: s.port })
process.on('message', async (cmd) => {
  if (cmd && typeof cmd === 'object' && 'seconds' in cmd && typeof cmd.seconds === 'number') {
    // Test-only match duration and score ceiling. Clients cannot set either to these values.
    if (cmd.seconds > 420)
      for (const room of s.rooms.values()) {
        room.rules.limit = 4000
        room.state.time = (cmd.seconds + 10) * 64
      }
    cpu = process.cpuUsage()
    start = performance.now()
    ticks = s.stats().ticks
    return
  }
  const used = process.cpuUsage(cpu),
    duration = (performance.now() - start) / 1000
  const profile = report?.()
  const stats = s.stats()
  clearInterval(watch)
  process.send!({
    memory,
    profile,
    warmupMs,
    ...stats,
    duration,
    hz: (stats.ticks - ticks) / duration,
    cpuPercent: (used.system + used.user) / 1e4 / duration,
    rssMB: process.memoryUsage().rss / 1e6,
    objects: [...s.rooms.values()].map((r) => ({
      players: r.players.size,
      tick: r.state.tick,
      score: [r.state.blue, r.state.red],
      broken: r.arena.broken.size,
      projectiles: r.shots.length,
    })),
  })
  await s.close()
  process.disconnect()
})
