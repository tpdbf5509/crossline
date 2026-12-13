import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
const pkgs = [
  'three',
  '@dimforge/rapier3d-compat',
  '@fontsource/black-han-sans',
  '@fontsource/barlow-condensed',
  '@fontsource-variable/noto-sans-kr',
  ...readdirSync('node_modules/@supabase').map((name) => '@supabase/' + name),
  'tslib',
]
const notes = [
  readFileSync('assets/furniture/LICENSE.txt', 'utf8'),
  'Meshoptimizer / meshopt_decoder · MIT\n' + readFileSync('node_modules/gltfpack/LICENSE.md', 'utf8'),
  'Basis Universal / Binomial LLC · Apache-2.0\n' +
    readFileSync('node_modules/@gpu-tex-enc/basis/LICENSE', 'utf8'),
]
for (const pkg of pkgs) {
  const dir = 'node_modules/' + pkg + '/'
  const meta = JSON.parse(readFileSync(dir + 'package.json', 'utf8'))
  if (!['MIT', 'Apache-2.0', 'OFL-1.1', '0BSD'].includes(meta.license)) throw Error('Review ' + pkg)
  const license = readdirSync(dir).find((n) => /^license(\.md|\.txt)?$/i.test(n))
  if (!license) throw Error('Missing license: ' + pkg)
  notes.push(pkg + ' ' + meta.version + ' · ' + meta.license + '\n' + readFileSync(dir + license, 'utf8'))
}
const manifest = JSON.parse(readFileSync('assets/manifest.json', 'utf8'))
for (const entry of manifest) {
  if (createHash('sha256').update(readFileSync(entry.file)).digest('hex') !== entry.fileHash)
    throw Error('Asset changed. Review license: ' + entry.file)
}
writeFileSync('apps/web/public/licenses.txt', notes.join('\n\n'))
