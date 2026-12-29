import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'
const files = new Set(
  execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean),
)
const isSecretFile =
  /(^|\/)(?:\.env(?:\..*)?|id_rsa|id_ed25519|credentials\.json|service-account\.json|[^/]+\.(?:pem|key|p12|pfx|jks|log))$|(^|\/)(\.ssh|\.oci|secrets|credentials)\//
const isExample = /(^|\/)\.env(?:\..+)?\.example$/
const patterns = [
  /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sb_secret_[a-zA-Z0-9_-]{16,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9_-]{24,})/,
  /eyJ[a-zA-Z0-9_-]{8,}\.eyJ[a-zA-Z0-9_-]{8,}\.[A-Za-z0-9_-]{12,}/,
  /postgres(?:ql)?:\/\/[^\s:]+:[^\s@]+@/i,
  /(?:SUPABASE_SERVICE_ROLE_KEY|JWT_SECRET|DATABASE_URL|CLIENT_SECRET|ACCESS_TOKEN|PRIVATE_KEY|SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY)[ \t]*[:=][ \t]*['"`](?!access_token['"`])[a-zA-Z0-9_.\/-]{10,}/i,
  /(?:SUPABASE_SERVICE_ROLE_KEY|JWT_SECRET|DATABASE_URL|CLIENT_SECRET|ACCESS_TOKEN|PRIVATE_KEY|SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY)[ \t]*[:=][ \t]*(?!this\.\w+\.\w+\)|\w+\.access_token[,;}])[a-zA-Z0-9_.\/-]{10,}/i,
]
function walk(dir) {
  for (const e of readdirSync(dir)) {
    const file = join(dir, e)
    if (statSync(file).isDirectory()) walk(file)
    else files.add(file)
  }
}
if (!existsSync('apps/web/dist/index.html')) throw Error('build first')
walk('apps/web/dist')
if (existsSync('apps/web/dist-pages')) walk('apps/web/dist-pages')
if (existsSync('apps/web/dist-cloud')) walk('apps/web/dist-cloud')
if (existsSync('apps/web/dist-practice')) walk('apps/web/dist-practice')
const failures = new Set()
for (const file of files) {
  if (isSecretFile.test(file) && !isExample.test(file)) {
    failures.add(file)
    continue
  }
  const data = readFileSync(file).toString('latin1')
  if (patterns.some((re) => re.test(data))) failures.add(file)
  if (
    file.startsWith('apps/web/dist') &&
    /SUPABASE_SERVICE_ROLE_KEY|JWT_SECRET|DATABASE_URL|SUPABASE_SECRET_KEY/.test(data)
  )
    failures.add(file)
}
for (const file of [
  '.env',
  '.env.local',
  'secrets/key',
  'credentials.json',
  'cert.pem',
  'id_ed25519',
  'request.log',
]) {
  if (!execFileSync('git', ['check-ignore', '--no-index', file], { encoding: 'utf8' }).trim())
    failures.add(file)
}
console.log('Scanned', files.size, 'files. Findings:', failures.size)
for (const file of failures) console.error('Review path:', file)
if (failures.size) process.exitCode = 1
