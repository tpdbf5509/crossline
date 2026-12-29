// Build deployment-specific files without credentials. No network or service writes.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { deployment } from '../apps/web/src/deployment.ts'
const read = (name: string) => readFile('deploy/' + name, 'utf8')
const { WEB_ORIGIN: web, VITE_GAME_SERVER_URL: game, SUPABASE_URL: auth } = process.env
const config = JSON.parse(await read('vercel.static.json'))
const headers = config.headers[0].headers
const csp = headers.find((h: { key: string }) => h.key === 'Content-Security-Policy')
const pages = process.argv.includes('--pages')
const dir = pages ? 'apps/web/dist-pages/' : 'apps/web/dist-cloud/'
let settings = null
if (web || game || auth) {
  if (!web || !game || !auth) throw Error('웹, 게임, 인증 HTTPS 출처가 모두 필요합니다.')
  // Same strict hostname rules for both public origins.
  deployment({ game: web, auth }, game)
  settings = deployment({ game, auth }, web)
  if (!settings) throw Error('배포 출처 오류')
  await mkdir('dist/host', { recursive: true })
  await writeFile(
    'dist/host/Caddyfile',
    (await read('Caddyfile')).replace('game.example.com', new URL(game).hostname),
  )
  await writeFile(
    'dist/host/server.env.example',
    (await read('.env.server.example'))
      .replace('https://play.example.com', web)
      .replace('SUPABASE_URL=', 'SUPABASE_URL=' + auth),
  )
}
csp.value = csp.value.replace(
  'https://game.example.com wss://game.example.com https://project.example.com',
  settings ? [settings.game, settings.game.replace('https:', 'wss:'), settings.auth].join(' ') : '',
)
if (csp.value.includes('example.com')) throw Error('배포 설정을 확인하세요.')
await writeFile(dir + 'deployment.json', JSON.stringify(settings ?? { game: null, auth: null }))
if (pages) await writeFile(dir + '.nojekyll', '')
else await writeFile(dir + 'vercel.json', JSON.stringify({ framework: null, headers: config.headers }, null, 2))
// Keep the browser policy even on plain static hosts without a headers API.
const html = await readFile(dir + 'index.html', 'utf8')
const policy = csp.value.replace("; frame-ancestors 'none'", '')
await writeFile(
  dir + 'index.html',
  html.replace(
    '<head>',
    '<head>\n    <meta http-equiv="Content-Security-Policy" content="' + policy + '" />',
  ),
)
console.log(settings ? 'Cloud origins configured' : 'Dedicated server pending. Local practice enabled.')
