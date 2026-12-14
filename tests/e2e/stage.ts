import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
const root = await mkdtemp(join(tmpdir(), 'crossline-config-'))
const web = 'https://crossline-multiplayer.vercel.app'
const game = 'https://play.example.org'
const auth = 'https://crossline-fixture.supabase.co'
const stage = async (env: NodeJS.ProcessEnv) => {
  await writeFile(join(root, 'apps/web/dist-cloud/index.html'), '<head></head>')
  await promisify(execFile)(process.execPath, [join(process.cwd(), 'scripts/stage.ts')], {
    cwd: root,
    env,
    timeout: 10000,
  })
}
try {
  await mkdir(join(root, 'apps/web/dist-cloud'), { recursive: true })
  await mkdir(join(root, 'deploy'))
  for (const f of ['Caddyfile', '.env.server.example', 'vercel.static.json'])
    await copyFile('deploy/' + f, join(root, 'deploy', f))
  const read = (file: string) => readFile(join(root, file), 'utf8')
  await stage({})
  assert.deepEqual(JSON.parse(await read('apps/web/dist-cloud/deployment.json')), { game: null, auth: null })
  await assert.rejects(stage({ WEB_ORIGIN: web }))
  const valid = { WEB_ORIGIN: web, VITE_GAME_SERVER_URL: game, SUPABASE_URL: auth }
  await assert.rejects(stage({ ...valid, VITE_GAME_SERVER_URL: 'http://play.example.org' }))
  await stage(valid)
  const caddy = await read('dist/host/Caddyfile')
  const conf = await read('dist/host/server.env.example')
  assert(caddy.includes('play.example.org {') && caddy.includes('127.0.0.1:3000'))
  assert(conf.includes('ALLOWED_ORIGINS=' + web) && conf.includes('SUPABASE_URL=' + auth))
  assert(conf.includes('DATABASE_URL=\n') && conf.includes('SUPABASE_PUBLISHABLE_KEY=\n'))
  const origins = game + ' wss://play.example.org ' + auth
  assert((await read('apps/web/dist-cloud/vercel.json')).includes(origins))
  assert((await read('apps/web/dist-cloud/index.html')).includes(origins))
  assert.deepEqual(JSON.parse(await read('apps/web/dist-cloud/deployment.json')), { game, auth })
  console.log(
    'PASS isolated staging: missing, partial, insecure and complete settings, matching Caddy, CSP and API origins',
  )
} finally {
  await rm(root, { recursive: true, force: true })
}
