// Linux release. No node_modules, frontend, DB migrations or host settings.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import {
  mkdir,
  mkdtemp,
  readFile,
  writeFile,
  rm,
  lstat,
  readdir,
  copyFile,
  constants,
} from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

const json = async (file) => JSON.parse(await readFile(file, 'utf8'))
const pkg = await json('package.json')
const lock = await json('package-lock.json')
assert.equal(pkg.version, lock.version)
assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
const dependencies = Object.fromEntries(
  ['ws', 'pg', 'jose', '@dimforge/rapier3d-compat'].map((name) => [name, pkg.dependencies[name]]),
)
const manifest = {
  name: 'crossline-dedicated',
  version: pkg.version,
  private: true,
  type: 'module',
  engines: pkg.engines,
  scripts: { start: pkg.scripts['start:dedicated'] },
  dependencies,
}
const packages = { '': manifest }
const pending = new Set(Object.keys(dependencies))
// Reuse integrity-pinned entries verbatim. Refuse changed resolution layouts.
for (const name of pending) {
  const key = 'node_modules/' + name
  const entry = lock.packages[key]
  assert(entry?.integrity?.startsWith('sha512-') && entry.resolved.startsWith('https://registry.npmjs.org/'))
  if (name in dependencies) assert.equal(entry.version, dependencies[name])
  assert(!entry.dev && !entry.link)
  assert(!Object.keys(lock.packages).some((k) => k.startsWith(key + '/node_modules/')))
  packages[key] = entry
  for (const dep of Object.keys({ ...entry.dependencies, ...entry.optionalDependencies })) pending.add(dep)
}
const output = join('dist', manifest.name + '-' + manifest.version + '.tar.gz')
const root = await mkdtemp(join(tmpdir(), 'crossline-release-'))
try {
  const sums = []
  async function add(file, data) {
    await mkdir(dirname(join(root, file)), { recursive: true, mode: 0o755 })
    await writeFile(join(root, file), data, { mode: 0o644, flag: 'wx' })
    sums.push(createHash('sha256').update(data).digest('hex') + '  ' + file)
  }
  const files = [
    'deploy/Caddyfile',
    'deploy/crossline.service',
    'deploy/.env.server.example',
    'deploy/README.md',
  ]
  for (const dir of [
    'apps/game-server/src',
    'packages/game-config',
    'packages/protocol',
    'packages/simulation',
  ]) {
    for (const file of await readdir(dir)) if (/^[a-zA-Z0-9-]+\.ts$/.test(file)) files.push(dir + '/' + file)
  }
  for (const file of files.sort()) {
    assert((await lstat(file)).isFile())
    await add(file, await readFile(file))
  }
  await add('package.json', JSON.stringify(manifest, null, 2) + '\n')
  await add(
    'package-lock.json',
    JSON.stringify(
      { name: manifest.name, version: manifest.version, lockfileVersion: 3, requires: true, packages },
      null,
      2,
    ) + '\n',
  )
  await add('SHA256SUMS', sums.join('\n') + '\n')
  await mkdir('dist', { recursive: true })
  const archive = join(root, 'bundle.tar.gz')
  execFileSync('tar', [
    '--sort=name',
    '--mtime=@0',
    '--owner=0',
    '--group=0',
    '--numeric-owner',
    '--mode=u+rwX,go+rX',
    '-czf',
    archive,
    '-C',
    root,
    'apps',
    'packages',
    'deploy',
    'package.json',
    'package-lock.json',
    'SHA256SUMS',
  ])
  const hash = createHash('sha256')
    .update(await readFile(archive))
    .digest('hex')
  try {
    await copyFile(archive, output, constants.COPYFILE_EXCL)
  } catch (e) {
    if (
      e.code !== 'EEXIST' ||
      createHash('sha256')
        .update(await readFile(output))
        .digest('hex') !== hash
    )
      throw e
  }
  console.log(hash, output)
} finally {
  await rm(root, { force: true, recursive: true })
}
