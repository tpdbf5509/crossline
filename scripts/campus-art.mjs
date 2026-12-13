// Offline, deterministic procedural surface tiles. UVs are in metres in the client.
import { PNG } from 'pngjs'
import { readdirSync, writeFileSync, readFileSync, mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
const out = 'apps/web/public/',
  temp = mkdtempSync(join(tmpdir(), 'sky-court-'))
for (const name of readdirSync('assets/furniture')
  .filter((x) => x.endsWith('.glb'))
  .sort()) {
  execFileSync('node_modules/.bin/gltfpack', [
    '-i',
    'assets/furniture/' + name,
    '-o',
    out + name,
    '-cc',
    '-ce',
    'ext',
    '-km',
    '-noq',
  ])
}
const n = 512,
  pi = Math.PI * 2
function noise(a, b) {
  let v = Math.imul(1619, a) ^ Math.imul(31337, b)
  v = Math.imul(v ^ (v >>> 13), 1597334677)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}
const clip = (x) => Math.min(255, Math.max(0, Math.round(x)))
function generate(name, fn) {
  const png = new PNG({ width: n, height: n })
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const color = fn(i, j, i / n, j / n)
      png.data.set([...color.map(clip), 255], 4 * (j * n + i))
    }
  const tmp = join(temp, name + '.png')
  writeFileSync(tmp, PNG.sync.write(png))
  execFileSync('node_modules/.bin/basisu-linux-x64', [
    '-ktx2',
    '-q',
    '220',
    '-mipmap',
    '-no_multithreading',
    '-file',
    tmp,
    '-output_file',
    out + name + '.ktx2',
  ])
  console.log(name, readFileSync(out + name + '.ktx2').length)
}
generate('maple', (i, j, u, v) => {
  const strip = j >> 5,
    s = noise(strip, 1)
  const band = Math.floor((u * 2 + s) % 2)
  const seam = j % 32 === 0 || (i + Math.floor(s * 256)) % 256 === 0
  const curve = v * 64 + 0.36 * Math.sin(u * pi * 2 + s * 50) + 0.21 * Math.cos(u * pi * 4 + v * 50)
  const grain = Math.sin(pi * curve) * 3 + Math.sin(curve * pi * 3) * 2
  const tone =
    222 +
    grain +
    4 * noise(i, j) +
    noise(strip, band + 14) * 25 +
    (s - 0.5) * 24 -
    (seam ? 49 : 0) -
    (j % 32 === 1 ? -9 : 0)
  return [tone, tone * 0.93, tone * 0.8]
})
generate('terrazzo', (i, j) => {
  let k = 225 + noise(i >> 7, j >> 7) * 22 + noise(i, j) * 8
  if (noise(i >> 1, j >> 1) < 0.12) k -= noise(i, j) * 43
  if (i % 128 < 2 || j % 128 < 2) k -= 56
  return [k, k * 0.998, k * 0.976]
})
generate('canvas', (i, j) => {
  const tone = 220 + noise(i, j) * 20 + 9 * Math.sin((i * pi) / 4) * Math.sin((j * pi) / 4)
  return [tone, tone, tone]
})
generate('masonry', (i, j) => {
  const r = j >> 5,
    a = (i + 48 * (r % 2)) % 512
  const l = 192 + noise(a >> 6, r) * 53 + noise(i, j) * 8
  return a % 64 < 2 || j % 32 < 2 ? [247, 244, 237] : [l, l * 0.91, l * 0.83]
})
generate('grain', (i, j) => [127 + noise(i, j) * 20 - 10, 127 + noise(j, i) * 20 - 10, 255])
generate('roughness', (i, j) => {
  const a = 160 + noise(i, j) * 55 + noise(i >> 4, j >> 4) * 20
  return [a, a, a]
})
