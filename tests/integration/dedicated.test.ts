import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { spawn, execFileSync } from 'node:child_process'
import { createServer as tlsServer } from 'node:tls'
import { connect, createServer } from 'node:net'
import { get } from 'node:https'
import WebSocket from 'ws'
import { serve } from '../../apps/game-server/src/server.ts'
import { serverConfig } from '../../apps/game-server/src/config.ts'
import { message } from '../../packages/protocol/index.ts'
import { VERSION } from '../../packages/game-config/index.ts'
import { gameOrigin } from '../../apps/web/src/gameOrigin.ts'

const origin = 'https://play.example.com'
test('dedicated production policy and public frontend origin reject ambiguous targets', () => {
  const config = { NODE_ENV: 'production', AUTH_ENABLED: '1', ALLOWED_ORIGINS: origin, TLS_PROXY: '1' }
  const server = serverConfig(config)
  assert(!server.serveWeb)
  assert.equal(server.host, '127.0.0.1')
  for (const extra of [
    { AUTH_ENABLED: '0' },
    { TLS_PROXY: '0' },
    { SERVER_PORT: '0' },
    { ALLOWED_ORIGINS: '' },
    { ALLOWED_ORIGINS: 'http://localhost' },
  ])
    assert.throws(() => serverConfig({ ...config, ...extra }))
  for (const value of [
    '*',
    'https://*.example.com',
    'http://play.example.com',
    'https://play.example.com/other',
    'https://name@play.example.com',
    'wss://play.example.com',
  ]) {
    assert.throws(() => serverConfig({ ...config, ALLOWED_ORIGINS: value }))
    assert.throws(() => gameOrigin(value, origin))
  }
  assert.throws(() => gameOrigin('http://localhost:3000', origin))
  assert.equal(gameOrigin(undefined, origin), origin)
  assert.equal(gameOrigin('https://game.example.com', origin), 'https://game.example.com')
})

test('cross-origin HTTP allowlist and account preflight, no static frontend on dedicated port', async () => {
  const s = await serve(0, [origin], { serveWeb: false })
  const base = 'http://127.0.0.1:' + s.port
  try {
    assert.equal((await fetch(base + '/')).status, 404)
    for (const path of ['/health', '/api/config', '/api/account']) {
      const denied = await fetch(base + path, { headers: { Origin: 'https://other.example.com' } })
      assert.equal(denied.status, 403)
      assert(!denied.headers.has('Access-Control-Allow-Origin'))
      const allowed = await fetch(base + path, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': path === '/api/account' ? 'POST' : 'GET',
        },
      })
      assert.equal(allowed.status, 204)
      assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), origin)
      assert.match(allowed.headers.get('Access-Control-Allow-Headers')!, /Authorization/)
    }
    const ok = await fetch(base + '/health', { headers: { Origin: origin } })
    assert.deepEqual(await ok.json(), { ok: true, version: VERSION })
    assert.equal(ok.headers.get('Access-Control-Allow-Origin'), origin)
  } finally {
    await s.close()
  }
})

test('loopback TLS termination, trusted HTTPS and WSS, direct cleartext rejected', async () => {
  // Ephemeral localhost test identity, only in process memory. No certificate or key files.
  const material = execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'ec',
      '-pkeyopt',
      'ec_paramgen_curve:prime256v1',
      '-nodes',
      '-subj',
      '/CN=localhost',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
      '-days',
      '1',
      '-keyout',
      '-',
      '-out',
      '-',
    ],
    { stdio: ['ignore', 'pipe', 'ignore'] },
  )
  const cert = material.subarray(material.indexOf('-----BEGIN CERTIFICATE'))
  const proxy = tlsServer({ key: material, cert }, (client) => {
    // Minimal one-request TLS relay for the test, matching the proxy contract.
    let buffer = Buffer.alloc(0)
    function handshake(chunk: Buffer) {
      buffer = Buffer.concat([buffer, chunk])
      if (buffer.indexOf('\r\n\r\n') === -1) return
      client.off('data', handshake)
      const backend = connect(s.port, '127.0.0.1')
      backend.on('error', () => client.destroy())
      client.on('close', () => backend.destroy())
      backend.write(buffer.toString().replace('\r\n', '\r\nX-Forwarded-Proto: https\r\n'))
      client.pipe(backend).pipe(client)
    }
    client.on('error', () => client.destroy())
    client.on('data', handshake)
  })
  const s = await serve(0, [origin], { serveWeb: false, tlsProxy: true })
  try {
    proxy.listen(0, '127.0.0.1')
    await once(proxy, 'listening')
    const port = (proxy.address() as import('node:net').AddressInfo).port
    assert.equal((await fetch('http://127.0.0.1:' + s.port + '/health')).status, 403)
    const direct = new WebSocket('ws://127.0.0.1:' + s.port + '/ws', { origin })
    assert.match((await once(direct, 'error'))[0].message, /403/)
    const status = await new Promise<number | undefined>((resolve, reject) => {
      get(
        { host: '127.0.0.1', port, path: '/health', headers: { Origin: origin }, ca: cert, agent: false },
        (res) => {
          res.resume()
          resolve(res.statusCode)
        },
      ).on('error', reject)
    })
    assert.equal(status, 200)
    const client = new WebSocket('wss://127.0.0.1:' + port + '/ws', { origin, ca: cert })
    await once(client, 'open')
    client.send(message('ping', { t: 22 }))
    assert.equal(JSON.parse((await once(client, 'message'))[0].toString()).type, 'pong')
    client.terminate()
  } finally {
    proxy.close()
    await s.close()
  }
})

test(
  'Node dedicated launcher emits bounded aggregate logs and shuts down cleanly',
  { timeout: 18000 },
  async () => {
    const probe = createServer()
    probe.listen(0, '127.0.0.1')
    await once(probe, 'listening')
    const port = (probe.address() as import('node:net').AddressInfo).port
    await new Promise<void>((resolve) => probe.close(() => resolve()))
    const child = spawn(
      process.execPath,
      ['--experimental-transform-types', 'apps/game-server/src/main.ts'],
      {
        env: { SERVER_PORT: String(port), LOG_INTERVAL_SECONDS: '5', SERVE_WEB: '0' },
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    )
    let output = ''
    const stopped = once(child, 'exit')
    try {
      for await (const data of child.stdout) {
        output += data.toString()
        if (!child.killed && output.includes('game_status')) child.kill('SIGTERM')
      }
      assert.equal((await stopped)[0], 0)
      const logs = output
        .trim()
        .split('\n')
        .map((x) => JSON.parse(x))
      assert.deepEqual(
        logs.map((x) => x.event),
        ['listening', 'game_status', 'stopping', 'stopped'],
      )
      assert.equal(logs[1].connections, 0)
      assert(logs[1].rssMiB > 0 && logs[1].cpuPercent >= 0)
      assert(!/token|key|password|authorization|database_url/i.test(output))
    } finally {
      if (child.exitCode === null) child.kill('SIGTERM')
    }
  },
)
