import { env } from './config.ts'
import { serve } from './server.ts'
import { warmup } from './warmup.ts'
import { VERSION, HZ, SNAP_EVERY } from '../../../packages/game-config/index.ts'

async function main() {
  if (process.argv.includes('--check')) {
    const { preflight } = await import('./preflight.ts')
    return preflight()
  }
  await warmup()
  const server = await serve(env.port, env.origins, {
    serveWeb: env.serveWeb && !process.argv.includes('--dedicated'),
  })
  const log = (event: string, values: Record<string, number> = {}) =>
    console.log(JSON.stringify({ at: new Date().toISOString(), event, ...values }))
  log('listening', { port: server.port, version: VERSION, simulationHz: HZ, snapshotHz: HZ / SNAP_EVERY })
  let cpu = process.cpuUsage()
  let time = performance.now()
  let previous = server.status()
  const monitor = setInterval(() => {
    const now = performance.now()
    const elapsed = (now - time) / 1000
    const used = process.cpuUsage(cpu)
    const state = server.status()
    const memory = process.memoryUsage()
    log('game_status', {
      ...state,
      ...server.takeTiming(),
      intervalTicks: state.ticks - previous.ticks,
      intervalDropped: state.dropped - previous.dropped,
      intervalSeconds: +elapsed.toFixed(3),
      cpuPercent: +((used.user + used.system) / 10000 / elapsed).toFixed(2),
      rssMiB: +(memory.rss / 1048576).toFixed(2),
      heapMiB: +(memory.heapUsed / 1048576).toFixed(2),
    })
    cpu = process.cpuUsage()
    time = now
    previous = state
  }, env.logSeconds * 1000)
  let stopping = false
  async function shutdown() {
    if (stopping) return
    stopping = true
    clearInterval(monitor)
    log('stopping', server.status())
    try {
      await server.close()
      log('stopped')
    } catch {
      console.error('종료 처리 실패')
      process.exitCode = 1
    }
  }
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, shutdown)
}
main().catch((err: unknown) => {
  console.error(
    (err as NodeJS.ErrnoException)?.code === 'EADDRINUSE'
      ? '서버 포트가 사용 중입니다.'
      : '게임 서버 시작 실패. 인증, 출처, TLS 및 포트 설정을 확인하세요.',
  )
  process.exitCode = 1
})
