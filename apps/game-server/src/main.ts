import { serve } from './server.ts'
import { warmup } from './warmup.ts'

// Complete the first physics queries before accepting connections.
await warmup()
const server = await serve()
console.log('개발 서버 준비 완료 · port', server.port)
for (const sig of ['SIGTERM', 'SIGINT'])
  process.once(sig, async () => {
    await server.close()
  })
