import { gateway } from '../load/gateway.ts'
import { readFile } from 'node:fs/promises'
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
const tls = process.argv.includes('--gateway')
const origin = (tls ? 'https' : 'http') + '://127.0.0.1:3013'
const server = await serve(3014, [origin], { serveWeb: false, tlsProxy: tls })
let proxy: Awaited<ReturnType<typeof gateway>> | undefined
let front: Awaited<ReturnType<typeof preview>> | undefined
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined
async function setup() {
  if (tls) proxy = await gateway(3014, { port: 3013, upstream: 3015 })
  const api = proxy ? new URL(proxy.url.replace('wss:', 'https:')).origin : 'http://127.0.0.1:3014'
  process.env.VITE_GAME_SERVER_URL = api
  const web = {
    root: 'apps/web',
    logLevel: 'error' as const,
    build: { outDir: '../../test-results/custom-dist', emptyOutDir: false },
  }
  await build(web)
  const headers: Record<string, string> = {}
  if (proxy) {
    const template = JSON.parse(await readFile('deploy/vercel.static.json', 'utf8'))
    for (const { key, value } of template.headers[0].headers)
      headers[key] = value.replaceAll('game.example.com', new URL(api).host)
  }
  front = await preview({
    ...web,
    preview: { port: tls ? 3015 : 3013, strictPort: true, host: '127.0.0.1', headers },
  })
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: [
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader',
      ...(proxy ? ['--ignore-certificate-errors-spki-list=' + proxy.pin] : []),
    ],
  })
}
const errors: string[] = []
async function open(url: string) {
  const page = await browser!.newPage({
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
  page.on('websocket', (socket) => {
    if (proxy && socket.url() !== proxy.url) errors.push('unexpected WebSocket URL')
  })
  const response = await page.goto(url)
  if (proxy) {
    assert(response?.headers()['content-security-policy']?.includes(new URL(proxy.url).origin))
    assert(await page.evaluate(() => window.isSecureContext))
  }
  await page.waitForSelector('#status .ok')
  return page
}
async function ready(page: Page) {
  await page.click('#ready')
  await page.waitForSelector('#ready:text("준비 취소")')
}
try {
  await setup()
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
    const socket = new WebSocket(proxy?.url ?? 'ws://127.0.0.1:3014/ws', { origin, ca: proxy?.ca })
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
    tls ? 'HTTPS/WSS' : 'HTTP/WS',
    size,
    'v',
    size,
    'two browsers, invite, move/swap, ready, lock, pause, reconnect, host transfer',
  )
} finally {
  await browser?.close()
  await proxy?.close()
  await server.close()
  await front?.close()
}
