import { school } from './campus/school.ts'
import { skyDome } from './campus/sky.ts'
import * as T from 'three'
import { layouts } from '../../../packages/game-config/index.ts'
import { mat, box, orb, tube, group, ink, metal, light, orange, blue, lemon } from './models.ts'

// Batch repeated architectural elements. Destructibles keep independent transforms.
function batch(scene: T.Scene, src: T.Group) {
  const groups = new Map<string, T.Mesh[]>()
  src.updateMatrixWorld()
  src.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    const key = m.geometry.uuid + m.material.uuid
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(m)
  })
  const meshes: T.InstancedMesh[] = []
  for (const list of groups.values()) {
    const m = new T.InstancedMesh(list[0].geometry, list[0].material, list.length)
    list.forEach((o, i) => m.setMatrixAt(i, o.matrixWorld))
    m.receiveShadow = true
    m.castShadow = true
    m.computeBoundingSphere()
    scene.add(m)
    meshes.push(m)
  }
  return meshes
}
export function campus(scene: T.Scene, weather: number, map: number) {
  if (map === 0) return school(scene, weather)
  const dome = skyDome(scene, weather)
  const blocks = layouts[map]
  const base = new T.Group(),
    breakable = new Map<number, T.Group>()
  const glass = new T.MeshPhysicalMaterial({
    color: 0x56cafa,
    roughness: 0.16,
    transparent: true,
    opacity: 0.36,
  })
  const sky = [0x80d5ff, 0xffad78, 0x243774, 0x90b1c3][weather]
  scene.background = new T.Color(sky)
  scene.fog = new T.Fog(sky, weather === 3 ? 17 : 32, weather === 3 ? 75 : 121)
  const sun = new T.DirectionalLight(
    [0xffecd3, 0xffbd89, 0xb8cdff, 0xdfeeff][weather],
    [2.2, 1.75, 0.91, 0.87][weather],
  )
  sun.position.set(17, 28, 12)
  sun.castShadow = true
  sun.shadow.autoUpdate = false
  let shadowState = ''
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -37, right: 37, bottom: -37, top: 37, near: 0.1, far: 85 })
  sun.shadow.normalBias = 0.018
  sun.shadow.bias = -0.0003
  const hemi = new T.HemisphereLight(0xeaf4ff, 0x9abaff, weather === 2 ? 1.25 : 1.94)
  scene.add(sun, hemi)
  const paint = (c: number, x: number, z: number, w: number, d: number, y = 0.011) => {
    const plane = new T.Mesh(new T.PlaneGeometry(w, d, Math.ceil(w / 3), Math.ceil(d / 3)), mat(c))
    plane.rotation.x = -Math.PI / 2
    const holder = group(scene, x, y, z)
    holder.add(plane)
    plane.receiveShadow = true
    paints.push(plane)
    return holder
  }
  const paints: T.Mesh[] = []
  const accent = (z: number) => (z > 0 ? blue : 0xed3959)
  for (const [i, b] of blocks.entries()) {
    const { x, y, z, w, h, d, kind } = b,
      loc = group(b.hp ? scene : base, x, y, z),
      c = accent(z)
    if (b.hp) breakable.set(i, loc)
    if (kind === 'floor') {
      paint([0, 0x646d67, 0xae9578, 0x688c9c, 0x4b5566][map], 0, 0, w, d, 0)
      for (const j of [-1, 1]) {
        for (let a = -6; a <= 6; a++) paint(map === 3 ? light : lemon, j * 1.3, a * 4, 0.12, 2)
        paint(light, j * 4.3, 0, 0.13, 60)
        if (map === 4) {
          paint(0x98a7b9, j * 14, 0, 16, 60, 0.006)
          for (let a = -3; a <= 3; a++) paint(light, a, 0.5 * j, 0.47, 1)
        }
        if (map === 3) {
          for (let a = -5; a <= 5; a++) box(base, 0xeefaff, j * 7, 5.91, a * 5, 5, 0.16, 0.38)
          paint(0x415679, j * 10, 0, 10, 60, 0.004)
        }
      }
    } else if (kind === 'container') {
      const v = z * x > 0 ? 0xc24534 : 0x29767a
      box(loc, v, 0, 0, 0, w, h, d, 0.061)
      for (let j = 0; j < w - 0.2; j += 0.45) box(loc, v, j - w / 2 + 0.15, 0, 0, 0.133, h, d + 0.094, 0.014)
      for (let j = 0; j < d - 0.2; j += 0.45) box(loc, v, 0, 0, j - d / 2 + 0.15, w + 0.095, h, 0.136, 0.016)
      for (const s of [-1, 1]) box(loc, ink, 0, s * (h / 2 - 0.05), 0, w + 0.11, 0.112, d + 0.113, 0)
    } else if (kind === 'steel' || kind === 'slab' || kind === 'stair' || kind === 'hangar') {
      box(loc, kind === 'steel' ? 0xcf612b : 0x8f9295, 0, 0, 0, w, h, d, 0.023)
      box(loc, lemon, 0, h / 2 - 0.14, 0, w + 0.01, 0.14, d + 0.01, 0)
      if (kind === 'steel')
        for (let k = -3; k <= 3; k++) box(loc, ink, 0, k * 0.9, 0, w + 0.04, 0.16, d + 0.04, 0)
    } else if (kind === 'shop' || kind === 'kiosk') {
      const v = x * z > 0 ? 0xff643d : 0x38bcaa
      box(loc, 0xefe9ca, 0, 0, 0, w, h, d)
      box(loc, 0x204569, 0, -0.45, 0, w + 0.02, h * 0.52, d + 0.022)
      box(loc, v, 0, h * 0.222, 0, w + 0.42, 0.54, d + 0.42)
      for (let k = -2; k <= 2; k++) {
        box(loc, light, 0, h * 0.222, k * 0.4, w + 0.44, 0.35, 0.19, 0.02)
        box(loc, v, k * 1.21, -0.47, 0, 0.16, h * 0.52, d + 0.04, 0)
      }
    } else if (kind === 'desk') {
      box(loc, 0xe0a065, 0, h / 2 - 0.07, 0, w, 0.14, d)
      for (const j of [-1, 1]) {
        box(loc, 0xe6edef, j * (w / 2 - 0.14), -0.04, 0, 0.28, h - 0.08, d)
        box(loc, 0xd4dfe5, j * 0.6, h / 2 + 0.055, 0, 0.61, 0.1, 0.39)
      }
      box(loc, metal, 0, 0.14, 0, w, 0.56, 0.14)
    } else if (kind === 'glass') {
      box(loc, 0xffffff, 0, 0, 0, w, h, d, 0).material = glass
      for (let j = -2; j <= 2; j++) box(loc, 0xb2faff, 0, 0, j, 0.245, 0.038, 0.8, 0)
      for (const s of [-1, 1]) box(loc, metal, 0, s * 1.45, 0, 0.25, 0.1, d, 0)
    } else if (kind === 'crate') {
      box(loc, orange, 0, 0, 0, w, h, d, 0.08)
      for (const j of [-1, 1]) {
        box(loc, ink, 0, j * (h / 2 - 0.089), 0, w + 0.01, 0.14, d + 0.01, 0.02)
        box(loc, lemon, j * w * 0.31, 0, 0, 0.2, h + 0.015, d + 0.015, 0.03)
        box(loc, light, 0, 0, (j * d) / 2, 0.67, 0.24, 0.03)
        box(loc, lemon, (j * w) / 2, 0, 0, 0.03, h, d * 0.22)
      }
    } else if (kind === 'pad') {
      box(loc, ink, 0, 0, 0, w, h, d, 0.1)
      box(loc, c, 0, 0.09, 0, w + 0.01, h - 0.25, d + 0.01, 0.12)
      for (const s of [-1, 1]) {
        box(loc, light, 0, 0.09, (s * d) / 2, w - 0.4, 0.092, 0.024, 0)
        box(loc, lemon, (s * w) / 2, 0.09, 0, 0.025, 0.119, d - 0.3, 0)
        for (let j = -1; j <= 1; j++)
          box(loc, light, j * 0.27, 0, (s * d) / 2, 0.134, 0.5, 0.035, 0).rotation.z = -0.4
      }
    } else if (kind === 'locker') {
      for (let j = -2; j <= 2; j++) {
        box(loc, c, 0, 0, j, w, h, 0.98, 0.054)
        for (let a = 0; a < 3; a++) box(loc, ink, 0, 0.8 - a * 0.11, j, w + 0.01, 0.05, 0.63, 0)
        box(loc, light, 0, 0.12, j - 0.24, w + 0.02, 0.35, 0.11, 0)
      }
    } else {
      box(loc, kind === 'canopy' ? metal : 0xe4ebed, 0, 0, 0, w, h, d, 0.015)
      if (kind === 'canopy') {
        for (let j = -4; j <= 4; j++) box(loc, light, 0, -0.35, j * 2.6, 3, 0.13, 0.23)
        continue
      }
      for (const [a, t] of [
        [0.19, 0.36],
        [1.08, 0.086],
        [h - 0.46, 0.7],
      ])
        box(loc, kind === 'side' ? blue : c, 0, -h / 2 + a, 0, w + 0.02, t, d + 0.02, 0)
      if (kind === 'hall' || kind === 'side') {
        for (let j = 1; j < d - 1; j += 2.4) {
          box(loc, 0x24456c, 0, 0.82, j - d / 2, w + 0.05, 1.72, 2.29, 0)
          box(loc, 0x5397b9, 0, 1.08, j - d / 2, w + 0.061, 1.03, 2.24, 0)
          box(loc, metal, 0, -0.064, j - d / 2, w + 0.26, 0.122, 2.43, 0)
        }
      }
    }
  }
  if (map === 2) {
    for (const s of [-1, 1]) {
      box(base, lemon, 24 * s, 11, 15 * s, 2, 22, 2)
      box(base, lemon, s * 13, 21, 15 * s, 36, 1, 1.5)
      tube(base, ink, s * 3, 17, 15 * s, 0.047, 7)
      box(base, orange, 3 * s, 13, 15 * s, 1, 0.71, 0.82)
    }
  }
  for (const s of [-1, 1]) {
    const z = s * 29.47
    for (let j = -5; j <= 5; j++) {
      box(base, 0x21436c, j * 3.9, 4.88, z, 3.76, 2.14, 0.14, 0)
      box(base, 0x569ccd, j * 3.9, 5.12, z, 3.7, 1.3, 0.16, 0)
      box(base, metal, j * 3.9, 3.78, z, 3.89, 0.17, 0.41, 0)
      for (let k = 0; k < 3; k++)
        box(base, light, j * 3.9 + (k - 1) * 0.5, 4.86, z - s * 0.1, 0.25, 1.35, 0.025, 0).rotation.z = -0.32
    }
    for (const j of [-1, 1]) {
      box(base, accent(s), j * 9, 1.84, z, 7.8, 3.62, 0.17, 0.04)
      for (let k = -2; k <= 2; k++)
        box(base, light, j * 9 + k * 0.99, 1.8, z - s * 0.11, 0.56, 2, 0.05, 0).rotation.z = -0.35
    }
    for (let j = -3; j <= 3; j++) {
      const h = 8 + Math.abs(Math.sin(j * 93 + s)) * 24
      box(base, 0xb5cde9, j * 13, h / 2, s * 55, 10, h, 11, 0.48)
      box(base, 0xc8dafa, s * 52, h / 2, j * 14, 12, h, 10, 0.37)
      for (let l = 7; l < h - 2; l += 2.5) {
        box(base, 0x527caa, j * 13, l, s * 55, 9, 0.98, 11.2, 0)
        box(base, 0x84a8c5, s * 52, l, j * 14, 12.3, 1.45, 9, 0)
      }
      orb(base, 0x52bb75, s * 26, 6.3, j * 9, 3.3, 3.5, 3.3)
      orb(base, 0xa9d34a, s * 26, 7.3, j * 9 + 2, 2.2, 2.5, 2.1)
    }
    for (const j of [-1, 1]) {
      tube(base, metal, j * 19, 6, s * 27, 0.145, 14)
      box(base, ink, j * 19, 13, s * 27, 5.4, 2.4, 0.42, 0.08)
      for (let k = -2; k <= 2; k++)
        for (let u = 0; u < 2; u++) box(base, light, j * 19 + k, 12.48 + u, s * 27, 0.88, 0.92, 0.48, 0.07)
    }
  }
  const meshes = batch(scene, base)
  const points = new T.BufferGeometry()
  const drops = Float32Array.from(
    { length: 3600 },
    (_, i) => Math.random() * (i % 3 === 1 ? 18 : 60) - (i % 3 === 1 ? 0 : 30),
  )
  points.setAttribute('position', new T.BufferAttribute(drops, 3))
  const rain = new T.Points(points, new T.PointsMaterial({ color: 0xc6f2ff, size: 0.052 }))
  if (weather === 3) scene.add(rain)
  return {
    breakable,
    update(t: number, dark: boolean, casters = '') {
      dome.update(t)
      if (shadowState !== casters || !sun.shadow.map) {
        sun.shadow.needsUpdate = true
        shadowState = casters
      }
      hemi.intensity = dark ? 0.55 : weather === 2 ? 1.25 : 1.94
      sun.visible = !dark
      if (weather === 3) {
        for (let i = 1; i < drops.length; i += 3) drops[i] = (drops[i] + 18 - ((t * 11) % 18)) % 18
        points.attributes.position.needsUpdate = true
      }
    },
    dispose() {
      dome.dispose()
      paints.forEach((m) => m.geometry.dispose())
      meshes.forEach((m) => m.dispose())
      sun.shadow.dispose()
      glass.dispose()
      points.dispose()
      rain.material.dispose()
    },
  }
}
