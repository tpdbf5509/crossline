import { Parties } from './party.ts'
import { authConfig } from './auth.ts'
import { Services, resultFor } from './persistence.ts'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { randomInt } from 'node:crypto'
import { monitorEventLoopDelay } from 'node:perf_hooks'
import { WebSocketServer, WebSocket } from 'ws'
import { env } from './config.ts'
import { Room, type Seat, type Rules } from './room.ts'
import { ready } from '../../../packages/simulation/index.ts'
import {
  VERSION,
  CAP,
  HZ,
  gear,
  paintKeys,
  defaults,
  maps,
  liveModes,
  mapVersion,
  colliderHash,
} from '../../../packages/game-config/index.ts'
import { message, unpack } from '../../../packages/protocol/index.ts'

const dist = new URL('../../web/dist/', import.meta.url)
const types: Record<string, string> = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.ktx2': 'image/ktx2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain',
}
const interval = 1000 / HZ
export function metrics(values: number[]) {
  const a = values.slice().sort((x, y) => x - y),
    n = a.length
  return {
    n,
    mean: a.reduce((t, x) => t + x, 0) / (n || 1),
    p95: a[Math.ceil(n * 0.95) - 1] ?? 0,
    p99: a[Math.ceil(n * 0.99) - 1] ?? 0,
    max: a.at(-1) ?? 0,
    over: a.filter((t) => t > interval).length,
  }
}
function code() {
  return Array.from({ length: 7 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('')
}
const names = /^[\p{L}\p{N}_ -]{1,14}$/u
export async function serve(
  port = env.port,
  origins = env.origins,
  options: { serveWeb?: boolean; tlsProxy?: boolean } = {},
) {
  const serveWeb = !env.production && (options.serveWeb ?? env.serveWeb)
  const tlsProxy = env.tlsProxy || !!options.tlsProxy
  await ready

  const rooms = new Map<string, Room>(),
    parties = new Parties()
  const config = authConfig()
  if (env.production && !config) throw Error('운영 인증이 필요합니다.')
  if (config && origins.some((s) => !s.startsWith('https://')))
    throw Error('인증 사용 시 HTTPS 출처만 허용합니다.')
  const services = config ? new Services(config) : null
  let apiWindow = 0,
    apiBudget = 0
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' " +
        (config?.url ?? '') +
        "; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    )
    res.setHeader('Referrer-Policy', 'no-referrer')
    const path = req.url?.split('?')[0]
    if (tlsProxy && req.headers['x-forwarded-proto'] !== 'https') {
      res.writeHead(403).end()
      return
    }
    if (path === '/health' || path === '/api/config' || path === '/api/account') {
      const origin = req.headers.origin
      res.setHeader('Vary', 'Origin')
      res.setHeader('Cache-Control', 'no-store')
      if (origin && !origins.includes(origin)) {
        res.writeHead(403).end()
        return
      }
      if (origin) res.setHeader('Access-Control-Allow-Origin', origin)
      if (req.method === 'OPTIONS') {
        const method = path === '/api/account' ? 'POST' : 'GET'
        if (!origin || req.headers['access-control-request-method'] !== method) {
          res.writeHead(403).end()
          return
        }
        res.setHeader('Access-Control-Allow-Methods', method)
        res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Cache-Control, Pragma')
        res.setHeader('Access-Control-Max-Age', '600')
        res.writeHead(204).end()
        return
      }
    }
    if (services && req.method === 'POST' && path === '/api/account') {
      if (!origins.includes(req.headers.origin ?? '')) {
        res.writeHead(403).end()
        return
      }
      if (Date.now() - apiWindow > 1000) {
        apiBudget = 0
        apiWindow = Date.now()
      }
      if (++apiBudget > 30) {
        res.writeHead(429).end()
        return
      }
      let uid: string
      try {
        uid = (await services.authorize(req.headers.authorization?.replace(/^Bearer /, '') ?? '')).uid
      } catch {
        res.writeHead(401).end()
        return
      }
      try {
        let body = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          body += chunk
          if (body.length > 4096) {
            res.writeHead(413).end()
            return
          }
        }
        const m = JSON.parse(body)
        if (m.action === 'account' && typeof m.name === 'string' && names.test(m.name))
          await services.register(uid, m.name)
        const data = await services.account(uid, m)
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify(data))
      } catch {
        res.writeHead(400).end()
      }
      return
    }
    if (path === '/api/config' && req.method === 'GET') {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(config ? { url: config.url, key: config.key } : {}))
      return
    }
    if (req.method !== 'GET') {
      res.writeHead(405).end()
      return
    }
    if (path === '/health') {
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ ok: !closed, version: VERSION }))
      return
    }
    if (!serveWeb) {
      res.writeHead(404).end()
      return
    }
    const file = path === '/' ? 'index.html' : (path?.slice(1) ?? '')
    if (!/^(assets\/)?[\w.-]+$/.test(file) || !types[extname(file)]) {
      res.writeHead(404).end()
      return
    }
    try {
      const data = await readFile(new URL(file, dist))
      res.setHeader('Content-Type', types[extname(file)])
      res.end(data)
    } catch {
      res.writeHead(404).end()
    }
  })
  const ws = new WebSocketServer({
    noServer: true,
    maxPayload: services ? 7168 : 1024,
    perMessageDeflate: false,
  })
  let closed = false,
    opened = 0,
    windowStart = performance.now()
  server.on('upgrade', (req, socket, head) => {
    if (performance.now() - windowStart > 1000) {
      opened = 0
      windowStart = performance.now()
    }
    if (
      closed ||
      ++opened > 64 ||
      req.url !== '/ws' ||
      (tlsProxy && req.headers['x-forwarded-proto'] !== 'https') ||
      !origins.includes(req.headers.origin ?? '') ||
      ws.clients.size >= 40
    ) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
      return
    }
    ws.handleUpgrade(req, socket, head, (client) => ws.emit('connection', client))
  })
  const count = () => [...rooms.values()].reduce((n, r) => n + r.seats.size, 0)
  const authStats = { renewals: 0, expiredSessions: 0, rejectedSessions: 0 }
  const heartbeats = new Map<WebSocket, number>()
  ws.on('connection', (socket) => {
    let room: Room | undefined, seat: Seat | undefined
    let paint = 0
    type Claim = Awaited<ReturnType<Services['authorize']>>
    let identity: Claim | undefined,
      sessionTimer: NodeJS.Timeout | undefined,
      renewalRequested = false,
      busy = false
    let start = performance.now(),
      packets = 0,
      commands = 0,
      errors = 0
    heartbeats.set(socket, 0)
    socket.on('error', () => socket.terminate())
    socket.on('pong', () => {
      if (seat) seat.rtt = Math.min(300, performance.now() - (heartbeats.get(socket) ?? performance.now()))
      heartbeats.set(socket, 0)
    })
    function endSession(code: 4002 | 4003) {
      if (socket.readyState !== WebSocket.OPEN) return
      if (code === 4002) authStats.expiredSessions++
      else authStats.rejectedSessions++
      socket.close(code)
    }
    // One deadline per authenticated connection, including idle parties and
    // spectators. Renew without detaching the seat or repeating the join handshake.
    function bindSession(session: Claim) {
      if (socket.readyState !== WebSocket.OPEN) return
      clearTimeout(sessionTimer)
      identity = session
      renewalRequested = false
      const lead = Math.min(120_000, (session.expires - session.issued) / 2)
      function check() {
        if (socket.readyState !== WebSocket.OPEN || identity !== session) return
        const left = session.expires - Date.now()
        if (left <= 0) return endSession(4002)
        if (!renewalRequested && left <= lead) {
          renewalRequested = true
          socket.send(message('renewSession'))
        }
        sessionTimer = setTimeout(check, Math.min(2_147_483_647, renewalRequested ? left : left - lead))
      }
      // Deliver authorized/renewed before any immediate renewal notice.
      sessionTimer = setTimeout(
        check,
        Math.max(1, Math.min(2_147_483_647, session.expires - Date.now() - lead)),
      )
    }
    socket.on('close', () => {
      clearTimeout(sessionTimer)
      parties.remove(socket)
      heartbeats.delete(socket)
      if (room && seat?.socket === socket) room.leave(seat, performance.now())
    })
    function reject(reason: string) {
      if (++errors > 6) {
        socket.close(4003)
        return
      }
      socket.send(message('error', { reason }))
    }
    socket.on('message', (raw, binary) => {
      const now = performance.now()
      if (now - start >= 1000) {
        packets = 0
        commands = 0
        start = now
      }
      if (++packets > 125 || (!binary && ++commands > 16)) {
        socket.close(4008)
        return
      }
      if (socket.readyState !== WebSocket.OPEN || (seat && seat.socket !== socket)) return
      if (identity && identity.expires <= Date.now()) return endSession(4002)
      if (binary) {
        if (services && !identity) {
          socket.close(4002)
          return
        }
        const input = unpack(raw as Buffer)
        if (!input || !seat || !room || !room.accept(seat, input)) reject('올바르지 않은 입력')
        return
      }
      let m
      try {
        m = JSON.parse(raw.toString())
      } catch {
        return reject('형식 오류')
      }
      if (m?.v !== VERSION || typeof m.type !== 'string') return reject('버전 불일치')
      if (m.type === 'auth' && services) {
        if (
          busy ||
          identity ||
          typeof m.token !== 'string' ||
          typeof m.name !== 'string' ||
          !names.test(m.name)
        )
          return reject('인증 형식 오류')
        busy = true
        services
          .authorize(m.token)
          .then(async (session) => {
            await services.register(session.uid, m.name)
            paint = Math.max(0, paintKeys.indexOf(await services.paint(session.uid)))
            if (session.expires <= Date.now()) return endSession(4002)
            bindSession(session)
            if (socket.readyState === 1) socket.send(message('authorized'))
          })
          .catch(() => {
            reject('세션 확인 실패')
            endSession(4003)
          })
          .finally(() => (busy = false))
        return
      }
      if (m.type === 'renew' && services) {
        const current = identity
        if (!current || !renewalRequested || busy || typeof m.token !== 'string')
          return reject('세션 갱신 요청 오류')
        busy = true
        services
          .authorize(m.token)
          .then((next) => {
            if (socket.readyState !== WebSocket.OPEN) return
            if (current.expires <= Date.now()) return endSession(4002)
            if (
              next.uid !== current.uid ||
              next.session !== current.session ||
              next.expires <= current.expires
            )
              return endSession(4003)
            authStats.renewals++
            bindSession(next)
            socket.send(message('renewed'))
          })
          .catch(() => endSession(4003))
          .finally(() => (busy = false))
        return
      }
      if (services && m.type !== 'list' && !identity) return reject('로그인이 필요합니다.')
      if (raw instanceof Buffer && raw.length > 1024) return reject('요청 크기 초과')
      if (m.type === 'ping' && Number.isFinite(m.t)) return socket.send(message('pong', { t: m.t }))
      if (!room || !seat) {
        if (m.type === 'party') {
          const partyCode = m.create === true ? code() : m.code
          if (
            typeof partyCode !== 'string' ||
            typeof m.name !== 'string' ||
            !names.test(m.name) ||
            !Number.isInteger(m.skin) ||
            m.skin < 0 ||
            m.skin > 3 ||
            parties.links.size + count() >= CAP ||
            !parties.join(socket, partyCode, m.name, m.skin, m.create === true)
          )
            return reject('파티 코드 또는 인원을 확인하세요.')
          return
        }
        if (m.type === 'list')
          return socket.send(
            message('list', {
              rooms: [...rooms.values()]
                .filter((r) => !r.rules.private && !r.ending)
                .map((r) => ({
                  code: r.code,
                  count: r.playing.length,
                  map: r.rules.map,
                  mode: r.rules.mode,
                })),
            }),
          )
        if (m.type === 'resume') {
          const r = rooms.get(m.code)
          const s = r && [...r.seats.values()].find((t) => t.token === m.token && (!t.until || now < t.until))
          if (!r || !s || r.ending || s.uid !== identity?.uid)
            return reject('세션이 만료되었거나 경기가 종료되었습니다.')
          room = r
          seat = s
          r.attach(s, socket)
          return
        }
        if (m.type !== 'join' || m.mapVersion !== mapVersion || m.hash !== colliderHash)
          return reject('맵 또는 프로토콜 불일치')
        if (
          identity &&
          [...rooms.values()].some(
            (r) => !r.ending && [...r.seats.values()].some((t) => t.uid === identity?.uid),
          )
        )
          return reject('이미 참가 중인 계정입니다.')
        const group = parties.get(socket)
        if (group && (!parties.host(socket) || !['quick', 'create'].includes(m.action)))
          return reject('파티장이 매칭 또는 방 만들기를 시작하세요.')
        if (count() + parties.links.size + (group ? 0 : 1) > CAP) return reject('서버 정원이 찼습니다.')
        if (
          typeof m.name !== 'string' ||
          !names.test(m.name) ||
          !m.name.trim() ||
          !Number.isInteger(m.skin) ||
          m.skin < 0 ||
          m.skin > 3 ||
          !Number.isInteger(m.weapon) ||
          !gear[m.weapon]
        )
          return reject('닉네임 또는 장비 오류')
        if (
          m.teamSize !== undefined &&
          (m.action !== 'create' || m.private !== true || m.mode !== 'tdm' || ![2, 5].includes(m.teamSize))
        )
          return reject('비공개 팀 데스매치에서 2대2 또는 5대5를 선택하세요.')
        if (group && m.teamSize && group.size > m.teamSize * 2)
          return reject('파티 인원이 경기 정원보다 많습니다.')
        const spec = m.spec === true
        let r: Room | undefined
        if (m.action === 'code') {
          if (typeof m.code !== 'string' || !rooms.has(m.code)) return reject('방 코드를 확인하세요.')
          r = rooms.get(m.code)
        } else {
          if (!['quick', 'create', 'practice'].includes(m.action) || spec) return reject('참가 방식 오류')
          if (
            !Number.isInteger(m.map) ||
            !maps[m.map] ||
            !liveModes.includes(m.mode) ||
            ![0, 1, 2, 3].includes(m.weather) ||
            ![60, 180, 480].includes(m.seconds) ||
            ![5, 10, 25, 50].includes(m.limit)
          )
            return reject('경기 규칙 오류')
          if (m.action === 'quick' && !group)
            r = [...rooms.values()].find(
              (a) => !a.rules.private && a.rules.mode === m.mode && a.rules.map === m.map && a.canJoin(),
            )
          if (!r) {
            let id = code()
            while (rooms.has(id)) id = code()
            const rules: Rules = {
              ...defaults,
              teamSize: m.teamSize,
              map: m.map,
              mode: m.action === 'practice' ? 'tdm' : m.mode,
              seconds: m.seconds,
              weather: m.weather,
              limit: m.limit,
              practice: m.action === 'practice',
              private: m.action === 'practice' || (m.action === 'create' && m.private === true),
            }
            if (rules.mode === 'device') {
              rules.limit = 7
              rules.seconds = 90
            }
            if (rules.mode === 'control' && m.action === 'quick') rules.limit = 200
            r = new Room(id, rules)
            r.rewardable =
              !group &&
              m.action === 'quick' &&
              m.seconds === defaults.seconds &&
              m.limit === (m.mode === 'tdm' ? 50 : 25)
            if (services) r.onEnd = (room, winner) => services.enqueue(resultFor(room, winner))
            rooms.set(r.code, r)
          }
        }
        if (r?.rules.teamSize && !spec && !r.canJoin())
          return reject(
            r.state.phase
              ? '이미 시작된 경기입니다. 관전으로 참가하세요.'
              : '선수 정원이 찼습니다. 관전으로 참가하세요.',
          )
        if (!r?.canJoin(spec)) return reject('해당 방에 입장할 수 없습니다.')
        room = r
        seat = r.join(socket, m.name.trim(), m.skin, m.weapon, spec, paint)
        seat.uid = identity?.uid
        parties.launch(socket, r.code)
        return
      }
      if (m.type === 'leave') {
        room.leave(seat, now, true)
        socket.close(1000)
        return
      }
      if (
        m.type === 'chat' &&
        typeof m.text === 'string' &&
        m.text.trim().length &&
        m.text.length <= 120 &&
        !/[\p{C}]/u.test(m.text)
      ) {
        if (now - seat.lastChat < 850) return reject('잠시 후 다시 전송하세요.')
        seat.lastChat = now
        for (const dst of room.seats.values()) {
          if (
            (seat.spec || m.team === true) &&
            (seat.spec !== dst.spec ||
              (!seat.spec &&
                (!room.team || room.players.get(seat.id)?.team !== room.players.get(dst.id)?.team)))
          )
            continue
          dst.socket?.send(message('chat', { id: seat.id, text: m.text, team: m.team === true }))
        }
        return
      }
      if (['start', 'ready', 'director', 'pause', 'team', 'swap'].includes(m.type))
        return room.control(seat, m.type, m.target, m.other)
      reject('지원하지 않는 요청')
    })
  })
  const beat = setInterval(() => {
    const now = performance.now()
    for (const [socket, t] of heartbeats) {
      if (t && now - t > 12000) {
        socket.terminate()
        continue
      }
      if (!t) {
        heartbeats.set(socket, now)
        socket.ping()
      }
    }
  }, 5000)
  const lag = monitorEventLoopDelay({ resolution: 10 })
  lag.enable()
  const times: number[] = [],
    delays: number[] = []
  let ticks = 0,
    dropped = 0,
    next = performance.now() + interval,
    timer: NodeJS.Timeout
  let maxTickMs = 0,
    slowTicks = 0,
    totalTickMs = 0,
    samples = 0
  function takeTiming() {
    const summary = {
      maxTickMs: +maxTickMs.toFixed(3),
      slowTicks,
      meanTickMs: +(totalTickMs / (samples || 1)).toFixed(3),
    }
    maxTickMs = slowTicks = totalTickMs = samples = 0
    return summary
  }
  function pump() {
    let catchup = 0
    while (performance.now() >= next && catchup++ < 4) {
      const t = performance.now()
      if (rooms.size) {
        delays[ticks % 200000] = t - next
        for (const [id, r] of rooms)
          if (!r.step(t)) {
            rooms.delete(id)
            r.free()
          }
        const duration = performance.now() - t
        times[ticks++ % 200000] = duration
        maxTickMs = Math.max(maxTickMs, duration)
        if (duration > interval) slowTicks++
        totalTickMs += duration
        samples++
      }
      next += interval
    }
    if (performance.now() - next > interval) {
      dropped++
      next = performance.now() + interval
    }
    timer = setTimeout(pump, Math.max(0, next - performance.now()))
  }
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject).listen(port, env.host, () => {
        server.off('error', reject)
        resolve()
      })
    })
  } catch (error) {
    clearInterval(beat)
    lag.disable()
    ws.close()
    await services?.close()
    throw error
  }
  next = performance.now() + interval
  pump()
  return {
    rooms,
    ws,
    port: (server.address() as import('node:net').AddressInfo).port,
    takeTiming,
    status: () => ({
      connections: ws.clients.size,
      rooms: rooms.size,
      seats: count(),
      ...authStats,
      pendingResults: services?.pending.size ?? 0,
      storageFailures: services?.failures ?? 0,
      reserved: [...rooms.values()].reduce(
        (n, r) => n + [...r.seats.values()].filter((s) => !s.socket).length,
        0,
      ),
      active: [...rooms.values()].filter((r) => r.state.phase === 1).length,
      ticks,
      dropped,
    }),
    stats: () => ({
      ticks,
      dropped,
      times: metrics(times),
      delays: metrics(delays),
      loopP95: lag.percentile(95) / 1e6,
      connections: ws.clients.size,
      rooms: rooms.size,
    }),
    close: async () => {
      closed = true
      clearTimeout(timer)
      clearInterval(beat)
      lag.disable()
      for (const r of rooms.values()) r.free()
      rooms.clear()
      await services?.close()
      for (const c of ws.clients) c.terminate()
      ws.close()
      await new Promise<void>((resolve) => server.close(() => resolve()))
    },
  }
}
