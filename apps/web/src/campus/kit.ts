import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { glbs, tiles, type Model } from './assets.ts'
import { atlas } from './atlas.ts'

export const steel = 0x354763,
  navy = 0x183459,
  teal = 0x078e95,
  red = 0xe95630,
  gold = 0xffaf28,
  cream = 0xffefd2,
  timber = 0xa35c39,
  birch = 0xffbc75,
  white = 0xfff6e4,
  blue = 0x286cbb
export const pi = Math.PI,
  signs = [-1, 1]
export type Point = [number, number, number]
const unit = new T.Vector3(0, 1, 0)
function softness() {
  const px = new Uint8Array(128 * 128 * 4)
  for (let i = 0; i < 128 * 128; i++) {
    const t = Math.max(0, 1 - Math.pow(((i % 128) - 63.5) / 64, 2) - Math.pow(((i >> 7) - 63.5) / 64, 2))
    px.set([255, 255, 255, Math.round(255 * t * t)], i * 4)
  }
  const map = new T.DataTexture(px, 128, 128)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
function surface(roughness: number, metalness = 0, key = '') {
  return new T.MeshStandardMaterial({
    vertexColors: true,
    roughness,
    metalness,
    map: tiles[key] || null,
    ...(key === 'maple' || key === 'terrazzo'
      ? {
          normalMap: tiles.grain || null,
          normalScale: new T.Vector2(0.53, 0.53),
          roughnessMap: tiles.roughness || null,
        }
      : {}),
  })
}
function finishes(labels: T.Texture, shade: T.Texture) {
  return {
    paint: surface(0.64),
    steel: surface(0.39, 0.48),
    rubber: surface(0.88),
    plastic: surface(0.36, 0.06),
    maple: surface(0.38, 0.07, 'maple'),
    brick: surface(0.94, 0, 'masonry'),
    tile: surface(0.5, 0.08, 'terrazzo'),
    wood: surface(0.58, 0.02, 'maple'),
    cloth: surface(0.84, 0, 'canvas'),
    concrete: surface(0.95, 0, 'canvas'),
    sign: new T.MeshStandardMaterial({ vertexColors: true, map: labels, roughness: 0.65, alphaTest: 0.44 }),
    pane: new T.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.125,
      roughness: 0.16,
      metalness: 0.3,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    bulb: new T.MeshBasicMaterial({ vertexColors: true }),
    shadow: new T.MeshBasicMaterial({
      map: shade,
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
    halo: new T.MeshBasicMaterial({
      map: shade,
      vertexColors: true,
      transparent: true,
      opacity: 0.21,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  }
}
type Surface = keyof ReturnType<typeof finishes>
type Part = { g: T.BufferGeometry; m: T.Matrix4; color: T.Color; tile?: number }
type Bucket = { surface: Surface; parts: Part[] }
const identity = new T.Matrix4()

// Assembly is done once in room-local coordinates. Keep frequent pieces as GPU
// instances, merge other fixed meshes by finish, and leave movable parts out.
export class Workshop {
  labels = atlas()
  shade = softness()
  mat = finishes(this.labels, this.shade)
  cache = new Map<string, T.BufferGeometry>()
  outputs: T.Mesh[] = []
  rooms: { root: T.Group; x: number; z: number; range: number }[] = []
  mesh(key: string, fn: () => T.BufferGeometry) {
    const hit = this.cache.get(key)
    if (hit) return hit
    const g = fn()
    this.cache.set(key, g)
    return g
  }
  build(parent: T.Object3D, fn: (k: Kit) => void) {
    const k = new Kit(this)
    fn(k)
    k.bake(parent)
  }
  room(scene: T.Scene, x: number, z: number, range: number, fn: (k: Kit) => void) {
    const root = new T.Group()
    root.name = 'campus-zone-' + [x, z, range].join('/')
    scene.add(root)
    this.rooms.push({ root, x, z, range })
    this.build(root, fn)
  }
  clear() {
    for (const g of this.cache.values()) g.dispose()
    this.cache.clear()
  }
  dispose() {
    this.clear()
    for (const m of this.outputs) {
      m.geometry.dispose()
      if (m instanceof T.InstancedMesh) m.dispose()
    }
    Object.values(this.mat).forEach((m) => m.dispose())
    this.labels.dispose()
    this.shade.dispose()
    this.rooms.length = 0
    this.outputs.length = 0
  }
}
export class Kit {
  private matrix = identity
  private buckets = new Map<Surface, Bucket>()
  constructor(private w: Workshop) {}
  at(x: number, y: number, z: number, ry: number, draw: () => void, rx = 0, rz = 0) {
    const prev = this.matrix
    this.matrix = prev
      .clone()
      .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z))
    draw()
    this.matrix = prev
  }
  part(g: T.BufferGeometry, c: number | T.Color, s: Surface = 'paint', m = identity, tile?: number) {
    if (!this.buckets.has(s)) this.buckets.set(s, { surface: s, parts: [] })
    this.buckets.get(s)!.parts.push({ g, color: new T.Color(c), m: this.matrix.clone().multiply(m), tile })
  }
  box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    s: Surface = 'paint',
    r = 0,
  ) {
    // Only floors and concrete ceiling panels bake light across X/Z.
    // Other boxes need at most vertical samples for grounding, regardless
    // of footprint. Keep the sampling mode in the geometry cache key.
    const bakeXZ = s === 'maple' || s === 'tile' || s === 'concrete'
    const g = this.w.mesh([w, h, d, r, bakeXZ].join(), () =>
      r
        ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2, h / 2, d / 2))
        : new T.BoxGeometry(
            w,
            h,
            d,
            bakeXZ && w > 3 && d > 1 ? Math.ceil(w) : 1,
            h > 3 && w * d > 2 ? Math.ceil(h) : 1,
            bakeXZ && d > 3 && w > 1 ? Math.ceil(d) : 1,
          ),
    )
    this.part(g, c, s, new T.Matrix4().makeTranslation(x, y, z))
  }
  // Use square tubes for the long roof ties, round profiles for chair frames and handrails.
  bar(c: number, a: Point, b: Point, r: number, s: Surface = 'steel', square = false) {
    const v = new T.Vector3(...a),
      t = new T.Vector3(...b).sub(v),
      l = t.length()
    const m = new T.Matrix4().makeRotationFromQuaternion(
      new T.Quaternion().setFromUnitVectors(unit, t.clone().normalize()),
    )
    const g = this.w.mesh('bar' + [r, l, square], () =>
      square ? new T.BoxGeometry(2 * r, l, 2 * r) : new T.CylinderGeometry(r, r, l, r > 0.12 ? 16 : 7),
    )
    this.part(g, c, s, m.setPosition(v.addScaledVector(t, 0.5)))
  }
  curve(c: number, points: Point[], r: number, s: Surface = 'steel', segments = 12) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    this.part(
      this.w.mesh('curve' + [points, r, segments], () => new T.TubeGeometry(path, segments, r, 6)),
      c,
      s,
    )
  }
  ring(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    line: number,
    s: Surface = 'paint',
    vertical = false,
  ) {
    const geo = this.w.mesh('ring' + [r, line], () => new T.TorusGeometry(r, line, 6, r > 1 ? 64 : 30))
    this.part(geo, c, s, new T.Matrix4().makeRotationX(vertical ? 0 : pi / 2).setPosition(x, y, z))
  }
  label(id: number, x: number, y: number, z: number, w: number, h: number, ry = 0, rx = 0) {
    this.at(
      x,
      y,
      z,
      ry,
      () =>
        this.part(
          this.w.mesh('label' + [w, h], () => new T.PlaneGeometry(w, h)),
          0xffffff,
          'sign',
          identity,
          id,
        ),
      rx,
    )
  }
  shade(x: number, z: number, w: number, d: number, y = 0.012, c = 0x301e33, halo = false) {
    this.part(
      this.w.mesh('plane' + [w, d], () => new T.PlaneGeometry(w, d)),
      c,
      halo ? 'halo' : 'shadow',
      new T.Matrix4().makeRotationX(-pi / 2).setPosition(x, y, z),
    )
  }
  asset(key: Model, x: number, y: number, z: number, size: number, yaw = 0, axis: 'x' | 'y' | 'z' = 'y') {
    const model = glbs.get(key)
    if (!model) return
    const bb = new T.Box3().setFromObject(model, true),
      mid = bb.getCenter(new T.Vector3()),
      bounds = bb.getSize(new T.Vector3())
    const k = size / bounds[axis]
    const scale = new T.Matrix4().makeScale(k, k, k).setPosition(-mid.x * k, -bb.min.y * k, -mid.z * k)
    this.at(x, y, z, yaw, () => {
      model.traverse((obj) => {
        if (!(obj instanceof T.Mesh)) return
        const mat = obj.material as T.MeshStandardMaterial
        this.part(
          obj.geometry,
          mat.color,
          /steel|metal/i.test(mat.name)
            ? 'steel'
            : /sofa|carpet|fabric/i.test(mat.name)
              ? 'cloth'
              : 'plastic',
          scale.clone().multiply(obj.matrixWorld),
        )
      })
      this.shade(0, 0, bounds.x * k * 1.75, bounds.z * k * 1.8, 0.013)
    })
  }
  private finish(root: T.Object3D, m: T.Mesh, s: Surface) {
    m.castShadow = !['halo', 'pane', 'sign', 'bulb', 'shadow'].includes(s)
    m.receiveShadow = !['halo', 'shadow', 'pane', 'bulb'].includes(s)
    m.matrixAutoUpdate = false
    m.frustumCulled = true
    m.name = 'campus/' + s
    root.add(m)
    this.w.outputs.push(m)
  }
  bake(root: T.Object3D) {
    const pos = new T.Vector3(),
      normal = new T.Vector3(),
      nm = new T.Matrix3()
    for (const { surface: s, parts } of this.buckets.values()) {
      const mat = this.w.mat[s],
        tileSize = (
          { maple: 3.6, wood: 2.75, tile: 2.5, cloth: 1.6, brick: 2.4, concrete: 3 } as Record<string, number>
        )[s]
      const groups = new Map<T.BufferGeometry, Part[]>()
      for (const p of parts) {
        if (!groups.has(p.g)) groups.set(p.g, [])
        groups.get(p.g)!.push(p)
      }
      const merged: Part[] = []
      for (const [geo, list] of groups) {
        if (list.length < 12 || tileSize || s === 'sign' || s === 'shadow' || s === 'halo') {
          merged.push(...list)
          continue
        }
        const g = geo.clone()
        const n = g.attributes.position.count
        g.setAttribute('color', new T.BufferAttribute(new Uint8Array(n * 3).fill(255), 3, true))
        const m = new T.InstancedMesh(g, mat, list.length)
        list.forEach((p, i) => {
          m.setMatrixAt(i, p.m)
          m.setColorAt(i, p.color)
        })
        m.computeBoundingSphere()
        this.finish(root, m, s)
      }
      if (!merged.length) continue
      const n = merged.reduce((a, p) => a + p.g.attributes.position.count, 0)
      const coords = new Float32Array(n * 3),
        normals = new Float32Array(n * 3),
        uvs = new Float32Array(n * 2),
        colors = new Uint8Array(n * 3),
        indices: number[] = []
      let off = 0
      for (const { m, g, color, tile } of merged) {
        const { position, normal: nor, uv } = g.attributes
        nm.getNormalMatrix(m)
        const count = g.index?.count ?? position.count
        for (let j = 0; j < count; j++) indices.push(off + (g.index ? g.index.getX(j) : j))
        for (let j = 0; j < position.count; j++, off++) {
          pos.fromBufferAttribute(position, j).applyMatrix4(m)
          normal.fromBufferAttribute(nor, j).applyNormalMatrix(nm)
          pos.toArray(coords, off * 3)
          normal.toArray(normals, off * 3)
          // Baked grounding and ceiling contact, in linear colour.
          let ao =
            s === 'bulb' || s === 'halo' || s === 'sign' || s === 'shadow' || normal.y > 0.6
              ? 1
              : (0.71 + 0.29 * Math.min(1, Math.max(0, pos.y) * 1.6)) * (normal.y < -0.6 ? 0.84 : 1)
          // A low-frequency vertex light bake: contact along the wall bases
          // and bounced light below ceiling panels, shared by all four skies.
          if ((s === 'tile' || s === 'maple') && pos.y < 0.012 && normal.y > 0.7) {
            const ax = Math.abs(pos.x),
              az = Math.abs(pos.z)
            const distance = Math.min(
              21.5 - ax,
              29.5 - az,
              az < 17.8 ? Math.abs(ax - 11.25) : 10,
              az < 19.7 ? Math.abs(ax - 15) : 10,
              ax > 15 ? Math.min(Math.abs(az - 8), Math.abs(az - 19.7)) : 10,
            )
            ao *= 0.6 + 0.4 * Math.min(1, Math.max(0, distance) * 1.3)
          }
          if (s === 'concrete' && normal.y < -0.7) {
            const dz = (Math.abs(pos.z) - 13.85) / 3.47
            ao *= 0.97 + 0.25 * Math.cos(dz * 2 * Math.PI)
          }
          colors[off * 3] = Math.min(255, Math.round(color.r * ao * 255))
          colors[off * 3 + 1] = Math.min(255, Math.round(color.g * ao * 255))
          colors[off * 3 + 2] = Math.min(255, Math.round(color.b * ao * 255))
          let u = uv?.getX(j) || 0,
            v = uv?.getY(j) || 0
          if (tileSize) {
            u = (Math.abs(normal.x) > 0.65 ? pos.z : pos.x) / tileSize
            v = (Math.abs(normal.y) > 0.65 ? pos.z : pos.y) / tileSize
          } else if (tile !== undefined) {
            u = ((tile % 4) + 0.01 + u * 0.98) / 4
            v = 1 - (Math.floor(tile / 4) + 0.012 + (1 - v) * 0.976) / 8
          }
          uvs[2 * off] = u
          uvs[2 * off + 1] = v
        }
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.BufferAttribute(coords, 3))
      geo.setAttribute('normal', new T.BufferAttribute(normals, 3))
      geo.setAttribute('uv', new T.BufferAttribute(uvs, 2))
      geo.setAttribute('color', new T.BufferAttribute(colors, 3, true))
      geo.setIndex(indices)
      this.finish(root, new T.Mesh(geo, mat), s)
    }
    this.buckets.clear()
  }
}
