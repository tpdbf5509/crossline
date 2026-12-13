import { chromium } from 'playwright'
import { serve } from '../../apps/game-server/src/server.ts'
const s = await serve(3002, ['http://127.0.0.1:3002'])
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const viewport = { width: 1152, height: 720 }
  const page = await b.newPage({ viewport })
  await page.goto('http://127.0.0.1:3002/')
  await page.waitForSelector('#status .ok')
  await page.click('#practice')
  await page.click('#lock')
  await page.waitForSelector('#ammo strong:not(:empty)')
  const stats = await page.evaluate(async () => {
    const c = document.querySelector<HTMLCanvasElement>('#world')!
    const gl = c.getContext('webgl2')!,
      ext = gl.getExtension('WEBGL_debug_renderer_info')
    const frames: number[] = []
    let t = performance.now()
    for (let i = 0; i < 106; i++) {
      await new Promise(requestAnimationFrame)
      const n = performance.now()
      if (i >= 6) frames.push(n - t)
      t = n
    }
    const mean = frames.reduce((a, b) => a + b, 0) / frames.length
    const sorted = frames.sort((a, b) => a - b)
    return {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable',
      n: frames.length,
      meanFrameMS: mean,
      p95MS: sorted[94],
      p99MS: sorted[98],
      fps: 1000 / mean,
      onePercentLow: 1000 / sorted[99],
      buffer: [c.width, c.height],
      heapBytes: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
        ?.usedJSHeapSize,
    }
  })
  console.log(JSON.stringify({ viewport, version: b.version(), ...stats }, null, 2))
} finally {
  await b.close()
  await s.close()
}
