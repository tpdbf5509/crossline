import { createHash } from 'node:crypto'
import type { TLSSocket } from 'node:tls'
// Start the actual deployment proxy with a disposable loopback CA. No system
// trust-store changes, admin listener, public ports, DNS or ACME requests.
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { get } from 'node:https'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { VERSION } from '../../packages/game-config/index.ts'
export const webOrigin = 'https://play.example.com'

export async function gateway(backend: number, front?: { port: number; upstream: number }) {
  const allowed = front ? 'https://127.0.0.1:' + front.port : webOrigin
  let pin = ''
  const template = await readFile(new URL('../../deploy/Caddyfile', import.meta.url), 'utf8')
  const probe = createServer()
  probe.listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const port = (probe.address() as import('node:net').AddressInfo).port
  await new Promise<void>((resolve) => probe.close(() => resolve()))
  const root = await mkdtemp(join(tmpdir(), 'crossline-tls-'))
  const config =
    '{\n admin off\n auto_https disable_redirects\n skip_install_trust\n}\n' +
    template
      .replace('game.example.com {', 'https://127.0.0.1:' + port + ' {\n    bind 127.0.0.1\n    tls internal')
      .replace('127.0.0.1:3000', '127.0.0.1:' + backend) +
    (front
      ? '\n' +
        allowed +
        ' {\n bind 127.0.0.1\n tls internal\n reverse_proxy 127.0.0.1:' +
        front.upstream +
        '\n}\n'
      : '')
  assert(config.includes('bind 127.0.0.1') && config.includes('reverse_proxy 127.0.0.1:' + backend))
  await writeFile(join(root, 'Caddyfile'), config)
  const child = spawn(
    process.env.CADDY_BIN || 'caddy',
    ['run', '--config', 'Caddyfile', '--adapter', 'caddyfile'],
    {
      cwd: root,
      env: { HOME: root, XDG_CONFIG_HOME: root, XDG_DATA_HOME: root, PATH: process.env.PATH },
      stdio: ['ignore', 'ignore', 'pipe'],
    },
  )
  // Never forward proxy request logs, URLs or headers to the test report.
  child.stderr.resume()
  let failed = false
  child.on('error', () => {
    failed = true
  })
  const stopped = new Promise<void>((resolve) =>
    child.once('close', () => {
      failed = true
      resolve()
    }),
  )
  const close = async () => {
    if (!failed) child.kill('SIGTERM')
    await stopped
    await rm(root, { recursive: true, force: true })
  }
  try {
    const check = (path: string, ca: Buffer, origin = allowed) =>
      new Promise<{ status: number | undefined; body: string; origin?: string }>((resolve, reject) => {
        const req = get(
          { host: '127.0.0.1', port, ca, path, headers: { Origin: origin }, agent: false },
          (res) => {
            const tls = res.socket as TLSSocket
            assert(tls.authorized)
            // Only pin the disposable leaf key authenticated above. Do not
            // disable certificate checks globally or install the test root.
            pin = createHash('sha256')
              .update(tls.getPeerX509Certificate()!.publicKey.export({ type: 'spki', format: 'der' }))
              .digest('base64')
            let body = ''
            res.on('data', (data) => (body += data))
            res.on('end', () =>
              resolve({ body, status: res.statusCode, origin: res.headers['access-control-allow-origin'] }),
            )
          },
        )
        req.setTimeout(3000, () => req.destroy(Error('proxy timeout')))
        req.on('error', reject)
      })
    for (let n = 0; n < 100; n++) {
      if (failed) throw Error('Caddy failed to start. Check CADDY_BIN and Caddyfile syntax.')
      const ca = await readFile(join(root, 'caddy/pki/authorities/local/root.crt')).catch(() => null)
      if (ca) {
        const health = await check('/health', ca).catch(() => null)
        if (health) {
          assert.equal(health.status, 200)
          assert.equal(health.origin, allowed)
          assert.deepEqual(JSON.parse(health.body), { ok: true, version: VERSION })
          assert.equal((await check('/', ca)).status, 404)
          assert.equal((await check('/api/config', ca, 'https://other.example.com')).status, 403)
          const url = 'wss://127.0.0.1:' + port + '/ws'
          const denied = new WebSocket(url, { origin: 'https://other.example.com', ca })
          assert.match((await once(denied, 'error'))[0].message, /403/)
          return { url, ca, pin, close }
        }
      }
      await sleep(100)
    }
    throw Error('No verified HTTPS response from the local Caddy gateway')
  } catch (err) {
    await close()
    throw err
  }
}
