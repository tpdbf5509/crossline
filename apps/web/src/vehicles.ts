import * as T from 'three'
import { mergeRigid } from './rig.ts'
import { box, orb, tube, orange, lemon, light, ink, metal, blue } from './models.ts'

export function vehicle(id: number) {
  const g = new T.Group(),
    c = [0, 0xe1364c, blue, 0x49beab, lemon, orange, 0x613ae0, 0xc345de, light, lemon, orange][id]
  function wheel(x: number, z: number, r: number) {
    tube(g, ink, x, r, z, r, r * 0.63, 'x')
    tube(g, metal, x, r, z, r * 0.71, r * 0.69, 'x')
    tube(g, light, x, r, z, r * 0.33, r * 0.72, 'x')
  }
  const wide = id === 1 || id === 8 || id === 9
  if (wide) {
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        wheel(s * 0.65, t * 0.58, 0.235)
        tube(g, metal, s * 0.561, 1.11, t * 0.49, 0.033, 1.03)
      }
      box(g, light, s * 0.42, 0.52, -0.923, 0.266, 0.125, 0.061)
    }
    box(g, c, 0, 0.437, 0, 1.45, 0.44, 1.864, 0.118)
    box(g, ink, 0, 0.684, 0.311, 1.18, 0.198, 0.75, 0.079)
    box(g, c, 0, 1.622, 0.046, 1.47, 0.137, 1.392, 0.066)
    if (id === 1) {
      box(g, 0x4b96c4, 0, 1, -0.65, 1.26, 0.65, 0.042).rotation.x = 0.42
      box(g, ink, 0, 0.335, -0.95, 0.89, 0.13, 0.1)
    }
    if (id === 9)
      for (const s of [-1, 1]) {
        box(g, metal, s * 0.43, 1, -0.99, 0.118, 2, 0.141)
        box(g, ink, s * 0.43, 0.09, -1.46, 0.165, 0.088, 1.04)
      }
  } else if (id === 2 || id === 10) {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5
      wheel(0.35 * Math.cos(a), 0.35 * Math.sin(a), 0.077)
      box(g, metal, 0.19 * Math.cos(a), 0.146, 0.19 * Math.sin(a), 0.41, 0.057, 0.071).rotation.y = -a
    }
    tube(g, ink, 0, 0.314, 0, 0.076, 0.39)
    box(g, c, 0, 0.542, 0, 0.79, 0.134, 0.73, 0.06)
    box(g, c, 0, 0.95, 0.35, 0.74, 0.87, 0.169, 0.072).rotation.x = 0.12
    for (const s of [-1, 1]) {
      box(g, ink, s * 0.387, 0.734, 0.03, 0.075, 0.32, 0.071)
      box(g, metal, s * 0.387, 0.9, 0, 0.093, 0.082, 0.512)
      if (id === 10) {
        tube(g, metal, s * 0.435, 0.549, 0.25, 0.147, 0.88, 'z')
        tube(g, orange, s * 0.435, 0.549, 0.71, 0.158, 0.12, 'z')
        orb(g, lemon, s * 0.435, 0.55, 0.79, 0.099)
      }
    }
  } else if (id === 3) {
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) wheel(s * 0.307, t * 0.38, 0.104)
      box(g, metal, s * 0.307, 0.213, 0, 0.066, 0.062, 0.91)
      box(g, metal, s * 0.307, 0.6, 0.45, 0.066, 0.91, 0.052)
      for (let j = -3; j <= 3; j++) box(g, light, s * 0.307, 0.68, j * 0.134, 0.035, 0.484, 0.036)
      box(g, c, s * 0.307, 0.92, 0, 0.061, 0.071, 0.93)
    }
    box(g, metal, 0, 0.45, 0, 0.656, 0.072, 0.92)
    for (let j = -3; j <= 3; j++) box(g, light, j * 0.098, 0.68, -0.42, 0.037, 0.484, 0.035)
    tube(g, orange, 0, 1.062, 0.476, 0.05, 0.79, 'x')
  } else if (id === 6) {
    for (const s of [-1, 1]) for (const t of [-1, 1]) wheel(s * 0.132, t * 0.312, 0.071)
    box(g, c, 0, 0.154, 0, 0.42, 0.082, 0.964, 0.041)
    for (const s of [-1, 1]) box(g, lemon, 0, 0.18, s * 0.51, 0.401, 0.082, 0.176).rotation.x = -s * 0.31
  } else {
    const small = id === 4
    for (const s of [-1, 1]) wheel(0, s * 0.548, small ? 0.137 : 0.307)
    tube(g, metal, 0, 0.65, -0.5, 0.05, 1.031).rotation.x = 0.096
    tube(g, ink, 0, 1.15, -0.44, 0.038, 0.76, 'x')
    box(g, c, 0, small ? 0.18 : 0.37, 0, small ? 0.226 : 0.147, 0.108, 1.134)
    if (!small) {
      box(g, metal, 0, 0.584, 0.176, 0.09, 0.52, 0.087)
      box(g, ink, 0, 0.833, 0.2, 0.266, 0.095, 0.42)
      box(g, c, 0, 0.583, -0.273, 0.104, 0.089, 0.749).rotation.x = 0.58
    }
    if (id === 7) {
      orb(g, c, 0, 0.59, -0.148, 0.357, 0.275, 0.521)
      tube(g, lemon, 0, 0.89, -0.584, 0.158, 0.19, 'z')
    }
  }
  return g
}

// Vehicles are rigidly mounted on one chassis. A single mesh keeps its own
// culling bounds and moves independently of other parked or occupied vehicles.
export function chassis(id: number, material: T.Material) {
  const root = vehicle(id),
    parts: T.Mesh[] = []
  root.updateMatrixWorld(true)
  root.traverse((m) => {
    if (m instanceof T.Mesh) parts.push(m)
  })
  const mesh = new T.Mesh(mergeRigid(root, parts), material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
