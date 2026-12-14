// Exercise the release bundle against a real loopback room. A local, intercepted
// synchronous request holds Chrome's main thread inside the next input timer.
// The timeout check thus runs before the browser can dispatch queued messages.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { chromium } from 'playwright'
import { serve } from '../../apps/game-server/src/server.ts'
const origin = 'http://127.0.0.1:3003'
const server = await serve(3003, [origin])
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined
let silent: WebSocket | undefined
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.setDefaultTimeout(90000)
  const errors: string[] = []
  let opened = 0,
    closed = 0,
    held = 0
  page.on('pageerror', (e) => errors.push(e.name))
  page.on('websocket', (ws) => {
    opened++
    ws.on('close', () => closed++)
  })
  await page.route(origin + '/test-delay', async (route) => {
    held++
    await new Promise((resolve) => setTimeout(resolve, 12500))
    await route.fulfill({ status: 200, body: 'ok' })
  })
  await page.addInitScript(() => {
    // Isolate the network loop from GPU speed. Leave native RAF available
    // to Playwright and to other callbacks. No time or socket substitutions.
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => (fn.toString().includes('requestAnimationFrame(') ? 1 : raf(fn))
    const win: Window = window
    const timer = win.setTimeout.bind(win)
    win.setTimeout = (fn, ms, ...args) => {
      if (
        typeof fn === 'function' &&
        ms !== undefined &&
        ms <= 100 &&
        fn.toString().includes('setTimeout(') &&
        fn.toString().includes('performance.now()')
      ) {
        return timer(() => {
          if (document.documentElement.dataset.pause === 'armed') {
            document.documentElement.dataset.pause = 'busy'
            const req = new XMLHttpRequest()
            req.open('GET', '/test-delay', false)
            req.send()
            document.documentElement.dataset.pause = 'done'
          }
          fn(...args)
        }, ms)
      }
      return timer(fn, ms, ...args)
    }
  })
  await page.goto(origin)
  await page.waitForSelector('#status .ok')
  await page.click('#practice')
  await page.click('#lock')
  await page.waitForFunction(() => !!document.pointerLockElement)
  const room = [...server.rooms.values()][0],
    seat = room.seats.get(1)!
  const initial = seat.socket
  assert(initial)
  // One deliberately silent peer, isolated to the loopback test server. The
  // server should evict it without disturbing the browser's healthy connection.
  silent = new WebSocket('ws://127.0.0.1:3003/ws', { origin, autoPong: false })
  await once(silent, 'open')
  const started = performance.now()
  let pings = 0,
    evictedAt = 0
  silent.on('ping', () => pings++)
  silent.once('close', () => {
    evictedAt = performance.now() - started
  })
  const tick = room.state.tick
  await page.evaluate(() => {
    document.documentElement.dataset.pause = 'armed'
  })
  await page.waitForFunction(() => document.documentElement.dataset.pause === 'done', null, { polling: 50 })
  await page.waitForTimeout(1600)
  const locked = await page.evaluate(() => !!document.pointerLockElement)
  const same = seat.socket === initial && initial?.readyState === 1
  const elapsedTicks = room.state.tick - tick
  console.log(JSON.stringify({ held, opened, closed, locked, same, elapsedTicks, errors }))
  assert.equal(held, 1)
  assert(elapsedTicks > 700)
  assert.equal(closed, 0)
  assert.equal(opened, 1)
  assert(same && locked)
  const z = room.players.get(1)!.z
  await page.keyboard.down('w')
  await page.waitForTimeout(400)
  await page.keyboard.up('w')
  assert(room.players.get(1)!.z < z - 0.5)
  assert.deepEqual(errors, [])
  console.log('Input resumed on original socket')

  // Stop only application traffic on the current downstream connection.
  // WebSocket control frames and the server simulation must keep running.
  const player = room.players.get(1)!
  const oldToken = seat.token
  let suppressed = 0
  const originalSend = initial.send
  const lossStart = performance.now()
  try {
    initial.send = () => {
      suppressed++
    }
    await page.waitForSelector('#lock', { timeout: 22000 })
  } finally {
    initial.send = originalSend
  }
  const recoveryMs = Math.round(performance.now() - lossStart)
  assert(recoveryMs >= 11500)
  assert(suppressed > 100)
  assert.equal(opened, 2)
  assert.equal(closed, 1)
  assert(initial !== seat.socket && seat.socket?.readyState === 1)
  assert(seat.token !== oldToken)
  assert(server.rooms.size === 1 && room.seats.get(1) === seat && room.players.get(1) === player)
  assert.equal(await page.evaluate(() => !!document.pointerLockElement), false)
  await page.click('#lock')
  await page.waitForFunction(() => !!document.pointerLockElement)
  const before = player.z
  await page.keyboard.down('s')
  await page.waitForTimeout(450)
  await page.keyboard.up('s')
  assert(player.z > before + 0.5)
  assert.equal(pings, 1)
  assert(evictedAt >= 12000 && evictedAt < 25000)
  assert.equal(server.ws.clients.size, 1)
  assert.deepEqual(errors, [])
  console.log(
    JSON.stringify({
      opened,
      closed,
      suppressed,
      recoveryMs,
      pings,
      evictionMs: Math.round(evictedAt),
      samePlayer: true,
      movement: true,
      errors,
    }),
  )
} finally {
  silent?.terminate()
  await browser?.close()
  await server.close()
}
