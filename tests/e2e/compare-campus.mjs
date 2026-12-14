// Compare a fixed, same-resolution campus survey against the shipped 0.1.4 captures.
// Counts include the material passes and any shadow updates in the measured frame.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'

const scenes = ['arrival', 'court', 'class', 'hall', 'window']
const [directory, measurements] = process.argv.slice(2)
assert(directory && measurements, 'Usage: node tests/e2e/compare-campus.mjs capture-dir survey.txt')
function survey(filename) {
  const result = new Map()
  for (const line of readFileSync(filename, 'utf8').trim().split(/\r?\n/)) {
    const split = line.indexOf(' ')
    if (split <= 0 || !scenes.includes(line.slice(0, split))) continue
    const name = line.slice(0, split)
    assert(!result.has(name), 'Duplicate ' + name)
    result.set(name, JSON.parse(line.slice(split + 1)))
  }
  return result
}
const prev = survey('docs/measurements/campus-0.1.4.txt')
const next = survey(measurements)
const results = {}
for (const name of scenes) {
  const a = prev.get(name),
    b = next.get(name)
  assert(a && b, 'Missing ' + name)
  const [old, current] = ['docs/screens/campus-0.1.4', directory].map((folder) =>
    PNG.sync.read(readFileSync(join(folder, name + '.png'))),
  )
  assert.deepEqual([old.width, old.height], [current.width, current.height])
  const count = old.width * old.height
  let changed = 0,
    absolute = 0
  for (let i = 0; i < old.data.length; i += 4) {
    let peak = 0
    for (let c = i; c < i + 3; c++) {
      const d = Math.abs(old.data[c] - current.data[c])
      absolute += d
      peak = Math.max(peak, d)
    }
    if (peak > 10) changed++
  }
  results[name] = {
    oldTriangles: a.triangles,
    triangles: b.triangles,
    reductionPct: +(100 * (1 - b.triangles / a.triangles)).toFixed(2),
    oldCalls: a.calls,
    calls: b.calls,
    meanAbsoluteRGB: +(absolute / (count * 3)).toFixed(4),
    pixelsAbove10Pct: +((100 * changed) / count).toFixed(4),
  }
  // Local regression budgets, not production FPS requirements.
  assert(b.triangles > 0 && b.triangles <= a.triangles * 0.8, name + ' triangle budget')
  assert(b.calls <= a.calls, name + ' draw call budget')
  assert(changed / count < 0.01, name + ' screenshot changed, inspect the rendering')
}
console.log(JSON.stringify(results, null, 2))
