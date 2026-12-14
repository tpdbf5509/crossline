import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { serve } from '../../apps/game-server/src/server.ts'

const count = Number(process.env.FRAME_SAMPLES ?? 100)
assert(Number.isInteger(count) && count >= 5 && count <= 10000)
const native = process.env.BROWSER_NATIVE === '1'
const wait = Number(process.env.BROWSER_WAIT_MS ?? 480000)
const s = await serve(3002, ['http://127.0.0.1:3002'])
try {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: native ? [] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  try {
    const viewport = { width: 1152, height: 720 }
    const page = await b.newPage({ viewport })
    page.setDefaultTimeout(wait)
    let sockets = 0
    page.on('websocket', () => sockets++)
    await page.goto('http://127.0.0.1:3002/')
    await page.waitForSelector('#status .ok')
    await page.click('#practice')
    await page.click('#lock')
    await page.waitForSelector('#ammo strong:not(:empty)')
    const { frames, ...stats } = await page.evaluate(
      async ({ count, wait }) => {
        const c = document.querySelector<HTMLCanvasElement>('#world')!
        const gl = c.getContext('webgl2')!
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unavailable'
        const frames: number[] = []
        const buffers = new Set<string>()
        // Count only actual match submissions, not RAF callbacks skipped by the FPS
        // limiter or offscreen passes. Do not force a GPU readback inside the loop.
        const clear = gl.clear,
          bind = gl.bindFramebuffer
        let target = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
        let warmup = 6,
          last = 0
        try {
          await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => reject(Error('Frame sample timeout')), wait)
            gl.bindFramebuffer = (kind, buffer) => {
              bind.call(gl, kind, buffer)
              if (kind !== gl.READ_FRAMEBUFFER) target = buffer
            }
            gl.clear = (mask) => {
              clear.call(gl, mask)
              if (target || !(mask & gl.COLOR_BUFFER_BIT)) return
              const now = performance.now()
              if (warmup > 0) warmup--
              else {
                frames.push(now - last)
                buffers.add(c.width + 'x' + c.height)
              }
              last = now
              if (frames.length === count) {
                clearTimeout(timer)
                resolve()
              }
            }
          })
        } finally {
          gl.clear = clear
          gl.bindFramebuffer = bind
        }
        return {
          renderer,
          locked: !!document.pointerLockElement,
          frames,
          buffers: [...buffers],
          heapBytes: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
            ?.usedJSHeapSize,
        }
      },
      { count, wait },
    )
    // Keep helpers on Node. TypeScript transpilation can insert module-local
    // bindings that are unavailable inside the standalone Chromium callback.
    const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length
    const sorted = [...frames].sort((a, b) => a - b)
    const percentile = (p: number) => sorted[Math.ceil(count * p) - 1]
    assert.equal(frames.length, count)
    assert(frames.every((ms) => Number.isFinite(ms) && ms > 0))
    console.log(
      JSON.stringify(
        {
          viewport,
          version: b.version(),
          sockets,
          ...stats,
          n: count,
          meanFrameMS: mean(frames),
          p95MS: percentile(0.95),
          p99MS: count >= 100 ? percentile(0.99) : null,
          fps: 1000 / mean(frames),
          onePercentLow: count >= 100 ? 1000 / mean(sorted.slice(-Math.ceil(count * 0.01))) : null,
          over50ms: frames.filter((t) => t > 50).length,
          over100ms: frames.filter((t) => t > 100).length,
          samplesMS: frames.map((ms) => +ms.toFixed(3)),
        },
        null,
        2,
      ),
    )
    assert.equal(sockets, 1)
    assert(stats.locked)
    if (native)
      assert(!/swiftshader|llvmpipe|software|unavailable/i.test(stats.renderer), 'Hardware GPU not confirmed')
  } finally {
    await b.close()
  }
} finally {
  await s.close()
}
