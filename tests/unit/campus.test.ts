import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Key, blocks, idle } from '../../packages/game-config/index.ts'
import { Arena, ready, spawn } from '../../packages/simulation/index.ts'
import { school } from '../../apps/web/src/campus/school.ts'
await ready
for (const side of [-1, 1]) {
  test('campus stairs, gallery and return without jumping ' + side, () => {
    const arena = new Arena(0)
    const p = { ...spawn(1, 0), x: 20 * side, z: -6 }
    function go(keys: number, count: number) {
      for (let i = 0; i < count; i++) arena.move(p, { ...idle(), keys })
    }
    try {
      go(Key.S, 198)
      assert(Math.abs(p.y - 3.315) < 0.05)
      go(side === 1 ? Key.A : Key.D, 121)
      assert(Math.abs(p.x) < 12 && p.y > 3.28)
      go(side === 1 ? Key.D : Key.A, 121)
      go(Key.W, 190)
      assert(p.z < -6 && p.y < 0.05)
    } finally {
      arena.free()
    }
  })
  test('campus wing ' + side + ' both hallways open to gym and rooms', () => {
    const arena = new Arena(0)
    try {
      for (const t of [-1, 1]) {
        const p = { ...spawn(1, 0), x: 6.2 * side, z: 9.32 * t }
        for (let j = 0; j < 160; j++) arena.move(p, { ...idle(), keys: side === 1 ? Key.D : Key.A })
        assert(Math.abs(p.x) > 16.2)
        const q = { ...spawn(1, 0), x: 13 * side, z: t * 23 }
        for (let j = 0; j < 206; j++) arena.move(q, { ...idle(), keys: t === 1 ? Key.W : Key.S })
        assert(Math.abs(q.z) < 9.3)
      }
    } finally {
      arena.free()
    }
  })
}
test('school meshes, detail visibility, breakable ids and resource disposal', () => {
  const scene = new T.Scene(),
    map = school(scene, 0)
  const camera = new T.PerspectiveCamera()
  camera.position.set(18, 1, 13)
  map.locate(camera)
  const count = () => {
    let n = 0
    scene.traverseVisible((m) => {
      if (m instanceof T.Mesh) n++
    })
    return n
  }
  const close = count()
  const details = scene.getObjectByName('campus-zone-18.25/13.85/12')
  assert(details?.visible)
  camera.position.set(0, 1, 0)
  map.locate(camera)
  assert(count() < close)
  assert(!details.visible)
  assert.deepEqual(
    [...map.breakable.keys()],
    blocks.flatMap((b, i) => (b.hp ? [i] : [])),
  )
  let freed = false
  scene.traverse((m) => {
    if (m instanceof T.Mesh && m.material.envMap)
      m.material.envMap.addEventListener('dispose', () => {
        freed = true
      })
  })
  map.dispose()
  assert(freed && map.breakable.size === 0 && !scene.environment)
})
test('shipping models require Meshopt and Basis texture tiles contain 10 mip levels', () => {
  const entries = JSON.parse(readFileSync('assets/manifest.json', 'utf8')) as { file: string }[]
  const files = entries.filter((e) => e.file.startsWith('apps/web/public/'))
  const models = files.filter((e) => e.file.endsWith('.glb'))
  const maps = files.filter((e) => e.file.endsWith('.ktx2'))
  assert.equal(models.length, 11)
  assert.equal(maps.length, 6)
  for (const { file } of models) {
    const data = readFileSync(file)
    assert.equal(data.toString('ascii', 0, 4), 'glTF')
    const json = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
    assert(json.extensionsRequired.includes('EXT_meshopt_compression'))
  }
  for (const { file } of maps) {
    const data = readFileSync(file)
    assert.equal(data.toString('ascii', 1, 7), 'KTX 20')
    assert.equal(data.readUInt32LE(20), 512)
    assert.equal(data.readUInt32LE(40), 10)
  }
})

test('exterior paint stays flat while identical floor footprints retain baked light samples', async () => {
  const { Workshop } = await import('../../apps/web/src/campus/kit.ts')
  const art = new Workshop()
  const root = new T.Group()
  try {
    art.build(root, (k) => {
      k.box(0xffffff, 0, -1.45, 0, 142, 0.4, 153)
      k.box(0xffffff, 0, 0, 0, 10, 0.2, 10)
      k.box(0xffffff, 0, 0, 0, 10, 0.2, 10, 'maple')
    })
    const painted = root.getObjectByName('campus/paint') as T.Mesh
    const floor = root.getObjectByName('campus/maple') as T.Mesh
    assert.equal(painted.geometry.index?.count, 72)
    assert(floor.geometry.index!.count > 1000)
    assert.equal(new T.Box3().setFromObject(painted).max.z, 76.5)
  } finally {
    art.dispose()
  }
})
