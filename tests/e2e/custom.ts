import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import { gateway } from '../load/gateway.ts'
import { readFile } from 'node:fs/promises'
import { build, preview } from 'vite'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { WebSocket } from 'ws'
import { chromium, type Page } from 'playwright'
import { serve } from '../../apps/game-server/src/server.ts'
import { colliderHash, defaults, mapVersion } from '../../packages/game-config/index.ts'
import { message } from '../../packages/protocol/index.ts'

const size = process.argv.includes('--five') ? 5 : 2
const cloud = process.argv.includes('--cloud')
const tls = process.argv.includes('--gateway')
const origin = (tls ? 'https' : 'http') + '://127.0.0.1:3013'
const identity = process.argv.includes('--auth')
  ? await (await import('./identity.ts')).localIdentity()
  : undefined
if (cloud) assert(identity, 'Cloud requires --auth --gateway')
if (identity) assert(tls, 'Use --auth with --gateway')
let nextUser = 0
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
    mode: cloud ? 'cloud' : 'production',
    logLevel: 'error' as const,
    build: { outDir: '../../test-results/custom-dist', emptyOutDir: false },
  }
  await build(web)
  if (cloud)
    await writeFile(
      'test-results/custom-dist/deployment.json',
      JSON.stringify({ game: api, auth: identity!.url }),
    )
  const headers: Record<string, string> = {}
  if (proxy) {
    const template = JSON.parse(await readFile('deploy/vercel.static.json', 'utf8'))
    for (const { key, value } of template.headers[0].headers)
      headers[key] = value
        .replaceAll('game.example.com', new URL(api).host)
        .replaceAll('https://project.example.com', identity?.url ?? 'https://project.example.com')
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
  let refreshed = false,
    renewed = false
  if (identity) {
    const user = nextUser++
    const api = new URL(proxy!.url.replace('wss:', 'https:')).origin
    const refresh = randomUUID()
    // The SDK runs unmodified. Local routes replace the external signup and
    // refresh endpoints and block all other outbound requests.
    await page.route('**/*', async (route) => {
      const req = route.request()
      const target = new URL(req.url())
      if ([api, origin].includes(target.origin)) return route.continue()
      if (target.origin !== identity.url || !['/auth/v1/signup', '/auth/v1/token'].includes(target.pathname))
        return route.abort()
      const headers = {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': req.headers()['access-control-request-headers'] ?? '*',
      }
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      if (req.method() !== 'POST') return route.abort()
      if (target.pathname.endsWith('/token')) {
        if (req.postDataJSON()?.refresh_token !== refresh) return route.abort()
        refreshed = true
      }
      const expires = refreshed ? 600 : 118
      await route.fulfill({
        headers,
        json: {
          access_token: await identity.sign(user, expires),
          refresh_token: refresh,
          expires_in: expires,
          // An SDK-derived expiry may be a second later than the signed JWT.
          expires_at: Math.floor(Date.now() / 1000) + expires + 1,
          token_type: 'bearer',
          user: {
            id: identity.users[user].uid,
            is_anonymous: true,
            aud: 'authenticated',
            role: 'authenticated',
            app_metadata: {},
            user_metadata: {},
          },
        },
      })
    })
  }
  page.on('websocket', (socket) => {
    if (identity)
      socket.on('framereceived', ({ payload }) => {
        if (typeof payload === 'string' && JSON.parse(payload).type === 'renewed') renewed = true
      })
    if (proxy && socket.url() !== proxy.url) errors.push('unexpected WebSocket URL')
  })
  const response = await page.goto(url)
  if (proxy) {
    assert(response?.headers()['content-security-policy']?.includes(new URL(proxy.url).origin))
    assert(await page.evaluate(() => window.isSecureContext))
  }
  await page.waitForSelector('#status .ok')
  if (identity) {
    await page.click('#guest', { timeout: 12000 })
    await page.waitForSelector('#guest', { state: 'detached', timeout: 12000 })
  }
  return {
    page,
    async checkRenewal() {
      if (!identity) return
      const end = Date.now() + 7000
      while (!renewed && Date.now() < end) await sleep(30)
      assert(refreshed && renewed, 'SDK token renewal and WSS acknowledgement')
    },
  }
}
async function ready(page: Page) {
  await page.click('#ready')
  await page.waitForSelector('#ready:text("준비 취소")')
}
try {
  await setup()
  await mkdir('test-results', { recursive: true })
  const { page: host, checkRenewal: checkHost } = await open(origin)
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
  await checkHost()
  const { page: guest, checkRenewal: checkGuest } = await open(link)
  await guest.fill('#joinName', '초대 친구')
  await guest.click('#via')
  await guest.waitForSelector('#moveTeam')
  await checkGuest()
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
    if (identity) {
      socket.send(message('auth', { token: await identity.sign(nextUser++), name }))
      assert(JSON.parse((await once(socket, 'message'))[0].toString()).type === 'authorized')
    }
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
    cloud ? 'cloud client' : 'default client',
    identity ? 'local SDK login + JWT renewal' : 'local guest',
    'two browsers, invite, move/swap, ready, lock, pause, reconnect, host transfer',
  )
} finally {
  await browser?.close()
  await proxy?.close()
  await server.close()
  await front?.close()
  await identity?.close()
}
