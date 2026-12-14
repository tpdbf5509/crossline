import { webOrigin } from './gateway.ts'
import { serve } from '../../apps/game-server/src/server.ts'
let warmupMs: number | undefined
if (process.argv.includes('--warm')) {
  const { warmup } = await import('../../apps/game-server/src/warmup.ts')
  const at = performance.now()
  await warmup()
  warmupMs = performance.now() - at
}
const takeProfile = process.argv.includes('--profile') ? (await import('./profile.ts')).profileTicks() : null
const tls = process.argv.includes('--gateway')
const identity = process.argv.includes('--auth')
  ? await (await import('../e2e/identity.ts')).localIdentity()
  : undefined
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
// Generated for this test process only. Lifetime puts the renewal burst
// roughly 15s into a 60s round, never in the lobby.
const sessions = identity
  ? await Promise.all(
      identity.users.slice(0, 20).map(async (_, i) => ({
        initial: await identity.sign(i, 140),
        next: await identity.sign(i),
      })),
    )
  : undefined
process.send!({ port: s.port, sessions })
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
  const profile = takeProfile?.()
  const stats = s.stats()
  clearInterval(watch)
  const report = {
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
  }
  if (identity) {
    const end = performance.now() + 5000
    while (s.status().pendingResults) {
      if (performance.now() > end) throw Error('storage deadline')
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    const { rows } = await identity.db.query<Record<string, number>>(`
      select (select count(*)::int from arena.matches) as matches,
             (select count(*)::int from arena.match_players) as players,
             (select count(*)::int from arena.currency_ledger) as rewards,
             (select count(*)::int from arena.match_settlements) as settlements
    `)
    const { renewals, expiredSessions, rejectedSessions, storageFailures } = s.status()
    process.send!({
      ...report,
      localAuth: { renewals, expiredSessions, rejectedSessions, storageFailures, ...rows[0] },
    })
  } else process.send!(report)
  await s.close()
  await identity?.close()
  process.disconnect()
})
