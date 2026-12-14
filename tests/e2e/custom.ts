import { build, preview } from 'vite'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { WebSocket } from 'ws'
import { chromium, type Page } from 'playwright'
import { serve } from '../../apps/game-server/src/server.ts'
import { colliderHash, defaults, mapVersion } from '../../packages/game-config/index.ts'
import { message } from '../../packages/protocol/index.ts'

const size = process.argv.includes('--five') ? 5 : 2
const origin = 'http://127.0.0.1:3013'
process.env.VITE_GAME_SERVER_URL = 'http://127.0.0.1:3014'
const web = {
  root: 'apps/web',
  logLevel: 'error' as const,
  build: { outDir: '../../test-results/custom-dist', emptyOutDir: false },
}
await build(web)
const front = await preview({ ...web, preview: { port: 3013, strictPort: true, host: '127.0.0.1' } })
const server = await serve(3014, [origin], { serveWeb: false })

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const errors: string[] = []
async function open(url: string) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  page.setDefaultTimeout(60000)
  page.on('pageerror', (err) => errors.push(err.name))
  await page.addInitScript(() => {
    // Exercise DOM and transport independently of software rendering speed.
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => (fn.toString().includes('requestAnimationFrame(') ? 1 : raf(fn))
  })
  await page.goto(url)
  await page.waitForSelector('#status .ok')
  return page
}
async function ready(page: Page) {
  await page.click('#ready')
  await page.waitForSelector('#ready:text("준비 취소")')
}
try {
  await mkdir('test-results', { recursive: true })
  const host = await open(origin)
  await host.click('#create')
  await host.selectOption('#teamSize', String(size))
  await host.click('#body .primary')
  await host.waitForSelector('#teams [data-seat]')
  assert(await host.isDisabled('#start'))
  await host.click('#share')
  await host.waitForSelector('#toast')
  const link = await host.evaluate(() => navigator.clipboard.readText())
  const room = [...server.rooms.values()][0]
  assert(link === origin + '/#room=' + room.code)
  const guest = await open(link)
  await guest.fill('#joinName', '초대 친구')
  await guest.click('#via')
  await guest.waitForSelector('#moveTeam')
  await guest.click('#moveTeam')
  await host.waitForSelector('#teams > div:first-child [data-seat="2"]')
  await guest.click('#moveTeam')
  await host.waitForSelector('#teams > div:last-child [data-seat="2"]')
  await ready(guest)
  for (const name of ['바나나', '멜론', '복숭아', '포도', '블루베리', '사과', '귤', '수박'].slice(
    0,
    size * 2 - 2,
  )) {
    const socket = new WebSocket('ws://127.0.0.1:3014/ws', { origin })
    await once(socket, 'open')
    socket.send(
      message('join', {
        ...defaults,
        action: 'code',
        hash: colliderHash,
        mapVersion,
        name,
        weapon: 0,
        skin: 1,
        code: room.code,
      }),
    )
    await once(socket, 'message')
    socket.send(message('ready'))
  }
  await host.waitForSelector('#start:enabled')
  await host.click('[data-seat="1"]')
  await host.click('[data-seat="2"]')
  await guest.waitForSelector('#ready:text-is("준비")')
  await host.waitForSelector('#teams > div:last-child [data-seat="1"]')
  await host.waitForSelector('#start:disabled')
  assert(!room.prepared)
  assert(await host.isDisabled('#start'))
  await ready(guest)
  await host.waitForSelector('#start:enabled')
  await host.screenshot({ path: 'test-results/custom-' + size + 'v' + size + '.png' })
  await host.click('#start')
  await guest.waitForSelector('#countdown')
  await guest.click('#lock')
  await guest.waitForFunction(() => !!document.pointerLockElement)
  await host.waitForSelector('#pause')
  assert.equal(room.state.phase, 1)
  await host.click('#pause')
  await host.waitForSelector('#pause:text("경기 재개")')
  assert(room.paused)
  await host.click('#pause')
  await host.waitForSelector('#pause:text("일시 정지")')
  assert(!room.paused)
  const previous = room.seats.get(2)!.socket as WebSocket
  previous.terminate()
  await guest.waitForSelector('#members')
  assert(room.seats.get(2)?.socket && room.seats.get(2)?.socket !== previous)
  assert.equal(server.status().reserved, 0)
  await host.click('#leave')
  await guest.evaluate(() => document.exitPointerLock())
  await guest.waitForSelector('#pause')
  assert.equal(room.host, 2)
  assert.equal(room.players.size, size * 2 - 1)
  assert.equal(room.state.phase, 1)
  assert.equal(server.rooms.size, 1)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    size,
    'v',
    size,
    'two browsers, invite, move/swap, ready, lock, pause, reconnect, host transfer',
  )
} finally {
  await browser.close()
  await server.close()
  await front.close()
}
