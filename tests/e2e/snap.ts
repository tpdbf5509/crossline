import { chromium } from 'playwright'
import { serve } from '../../apps/game-server/src/server.ts'
const s = await serve(3001, ['http://127.0.0.1:3001'])
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => console.log(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 120))
  })
  await page.goto('http://127.0.0.1:3001/')
  await page.waitForTimeout(1300)
  await page.screenshot({ path: '/tmp/lobby.png' })
} finally {
  await b.close()
  await s.close()
}
