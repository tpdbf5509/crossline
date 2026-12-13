import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { gear } from '../../../packages/game-config/index.ts'
export const ink = 0x17213b,
  metal = 0x354366,
  light = 0xf9f7e9,
  orange = 0xff5a16,
  blue = 0x1763ed,
  lemon = 0xffc327
const mats = new Map<number, T.MeshStandardMaterial>(),
  geos = new Map<string, T.BufferGeometry>()
// Construction is synchronous. Cache the two tessellations independently.
let coarse = false
export function distantModel<T>(factory: () => T) {
  const previous = coarse
  try {
    coarse = true
    return factory()
  } finally {
    coarse = previous
  }
}
function geo(id: string, fn: () => T.BufferGeometry) {
  if (coarse) id = 'far:' + id
  if (!geos.has(id)) geos.set(id, fn())
  return geos.get(id)!
}
export function mat(c: number) {
  if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.53 }))
  return mats.get(c)!
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function mesh(parent: T.Object3D, g: T.BufferGeometry, c: number, x: number, y: number, z: number) {
  const m = new T.Mesh(g, mat(c))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
export function box(
  parent: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.03,
) {
  const g = geo([w, h, d, r].join(), () =>
    r && !coarse ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
  )
  return mesh(parent, g, c, x, y, z)
}
export function orb(parent: T.Object3D, c: number, x: number, y: number, z: number, w: number, h = w, d = w) {
  const m = mesh(
    parent,
    geo('orb', () => new T.SphereGeometry(1, coarse ? 12 : 32, coarse ? 8 : 20)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
export function tube(
  parent: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  axis = 'y',
) {
  const m = mesh(
    parent,
    geo('cyl', () => new T.CylinderGeometry(1, 1, 1, coarse ? 10 : 32)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(r, h, r)
  if (axis === 'x') m.rotation.z = Math.PI / 2
  if (axis === 'z') m.rotation.x = Math.PI / 2
  return m
}
function limb(p: T.Object3D, c: number, a: number[], b: number[], r: number) {
  const v = new T.Vector3(...b).sub(new T.Vector3(...a))
  const m = mesh(
    p,
    geo('arm' + [r, v.length()], () => new T.CapsuleGeometry(r, v.length(), coarse ? 3 : 8, coarse ? 8 : 20)),
    c,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
  )
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  return m
}
// Each contour is a closed strip around the camera's Z axis. No triangles span the opening.
export function bezel(parent: T.Group, color: number, profile: [number, number][]) {
  const geometry = geo('bezel:' + profile.join(), () => {
    const points = [...profile, profile[0]].map(([radius, z]) => new T.Vector2(radius, z))
    return new T.LatheGeometry(points, 96).rotateX(Math.PI / 2)
  })
  return mesh(parent, geometry, color, 0, 0, 0)
}
export function blaster(index: number, skin?: number, exterior = true) {
  const root = new T.Group(),
    c = skin ?? gear[index].color
  if (index >= 8) {
    tube(root, ink, 0.23, 0, 0, 0.045, 0.48, 'x')
    for (let j = 0; j < 5; j++) tube(root, j % 2 ? orange : lemon, 0.21 + j * 0.05, 0, 0, 0.049, 0.02, 'x')
    if (index === 8) {
      tube(root, metal, -0.23, 0, 0, 0.25, 0.085, 'z')
      tube(root, ink, -0.23, 0, 0.042, 0.218, 0.01, 'z')
      orb(root, light, -0.24, 0.01, 0.06, 0.124, 0.105, 0.02)
      orb(root, lemon, -0.24, 0.01, 0.08, 0.057, 0.055, 0.03)
      for (const side of [-1, 1]) orb(root, ink, -0.24 + side * 0.022, 0.023, 0.108, 0.006, 0.01, 0.005)
      tube(root, c, -0.23, 0, -0.049, 0.19, 0.014, 'z')
      tube(root, lemon, -0.23, 0, -0.061, 0.105, 0.014, 'z')
    } else {
      limb(root, c, [0.07, 0, 0], [-0.55, 0, 0], 0.096)
      tube(root, blue, -0.19, 0, 0, 0.1, 0.14, 'x')
      for (let j = 0; j < 8; j++)
        orb(
          root,
          lemon,
          -0.19,
          Math.sin((j * Math.PI) / 4) * 0.099,
          Math.cos((j * Math.PI) / 4) * 0.099,
          0.029,
        )
      for (let i = 0; i < 3; i++) tube(root, light, -0.42 + i * 0.055, 0, 0, 0.098, 0.026, 'x')
    }
    return root
  }
  const long = [1, 0.8, 1.3, 0.95, 0.57, 1.14, 1.1, 0.97][index]
  root.scale.x = long
  const thick = index === 6 || index === 7
  if (index !== 4 && index !== 7) {
    box(root, ink, 0.45, 0.015, 0, 0.38, 0.18, 0.164)
    box(root, metal, 0.61, 0.01, 0, 0.09, 0.225, 0.19)
  }
  box(root, ink, 0.16, -0.15, 0, 0.104, 0.28, 0.115).rotation.z = 0.23
  if ([0, 1, 2].includes(index)) {
    box(root, metal, -0.08, -0.15, 0, 0.13, 0.32, 0.126).rotation.z = -0.19
    box(root, c, -0.106, -0.29, 0, 0.143, 0.064, 0.145, 0.012).rotation.z = -0.19
  }
  box(root, ink, 0, 0, 0, 0.79, 0.245, 0.2, 0.048)
  box(root, light, 0.14, 0.041, 0, 0.38, 0.165, 0.211)
  box(root, c, -0.209, 0.025, 0, 0.384, 0.223, 0.226, 0.05)
  box(root, ink, -0.1, 0.153, 0, 0.44, 0.045, 0.13, 0.01)
  for (let i = 0; i < 6; i++) box(root, metal, -0.29 + i * 0.067, 0.177, 0, 0.024, 0.017, 0.128, 0)
  if (exterior && index !== 4) {
    tube(root, index === 2 ? ink : metal, 0.093, 0.217, 0, 0.07, index === 2 ? 0.42 : 0.19, 'x')
    tube(root, c, index === 2 ? -0.106 : 0.007, 0.217, 0, 0.076, 0.045, 'x')
    tube(root, 0x40ecff, index === 2 ? -0.13 : -0.018, 0.217, 0, 0.055, 0.006, 'x')
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      box(root, ink, -0.313 + j * 0.064, 0.034, 0.112 * side, 0.025, 0.09, 0.013, 0.006).rotation.z = -0.22
    box(root, ink, 0.12, 0.035, 0.1 * side, 0.18, 0.1, 0.024, 0.015)
    for (let j = 0; j < 3; j++)
      box(root, 0x53f6fc, 0.073 + j * 0.044, 0.035, 0.113 * side, 0.023, 0.061, 0.008, 0.004).rotation.z =
        -0.22
    if (index !== 4 && index !== 7)
      for (let j = 0; j < 2; j++)
        box(root, c, 0.44 + j * 0.075, 0.017, 0.082 * side, 0.04, 0.141, 0.012, 0.006).rotation.z = 0.28
  }
  tube(root, metal, -0.478, 0.02, 0, thick ? 0.17 : 0.088, 0.228, 'x')
  tube(root, ink, -0.586, 0.02, 0, thick ? 0.195 : 0.113, 0.167, 'x')
  tube(root, c, -0.664, 0.02, 0, thick ? 0.189 : 0.118, 0.064, 'x')
  tube(root, ink, -0.698, 0.02, 0, thick ? 0.143 : 0.08, 0.012, 'x')
  tube(root, 0xffb942, -0.706, 0.02, 0, 0.045, 0.013, 'x')
  if (index === 5)
    for (let i = 0; i < 6; i++)
      tube(
        root,
        metal,
        -0.604,
        0.02 + 0.086 * Math.sin(i * 1.047),
        0.086 * Math.cos(i * 1.047),
        0.032,
        0.33,
        'x',
      )
  // Arcade silhouettes repeat in the locker and in the first-person view.
  const cyan = 0x53f6fc
  if (index === 0) {
    for (const side of [-1, 1]) {
      box(root, c, 0.33, 0.008, side * 0.105, 0.29, 0.145, 0.04, 0.017)
      for (let j = 0; j < 3; j++)
        box(root, light, 0.27 + j * 0.054, 0.013, side * 0.127, 0.026, 0.116, 0.008, 0).rotation.z = -0.39
    }
    tube(root, lemon, -0.48, 0.02, 0, 0.113, 0.052, 'x')
    box(root, c, 0.565, 0.1, 0, 0.18, 0.073, 0.196)
  } else if (index === 1) {
    for (const side of [-1, 1]) {
      tube(root, ink, 0.27, 0.009, side * 0.12, 0.117, 0.072, 'z')
      tube(root, c, 0.27, 0.009, side * 0.16, 0.09, 0.025, 'z')
      tube(root, light, 0.27, 0.009, side * 0.177, 0.052, 0.022, 'z')
    }
    for (let j = 0; j < 3; j++) tube(root, j === 1 ? light : c, -0.47 + j * 0.055, 0.02, 0, 0.105, 0.034, 'x')
    box(root, c, 0.555, 0.008, 0, 0.211, 0.12, 0.2)
  } else if (index === 2) {
    for (let j = 0; j < 4; j++) tube(root, j % 2 ? c : cyan, -0.745 - j * 0.07, 0.02, 0, 0.065, 0.056, 'x')
    tube(root, ink, -1.045, 0.02, 0, 0.099, 0.182, 'x')
    tube(root, c, -1.132, 0.02, 0, 0.105, 0.034, 'x')
    box(root, c, 0.47, 0.094, 0, 0.31, 0.077, 0.174)
    const comet = group(root)
    comet.name = 'bolt'
    limb(comet, metal, [0.215, 0.03, 0.085], [0.215, 0.03, 0.263], 0.032)
    orb(comet, c, 0.215, 0.03, 0.27, 0.067)
    tube(comet, cyan, 0.215, 0.03, 0.33, 0.037, 0.014, 'z')
  } else if (index === 3) {
    tube(root, ink, -0.335, -0.125, 0, 0.096, 0.605, 'x')
    const wave = group(root)
    wave.name = 'pump'
    box(wave, c, -0.312, -0.094, 0, 0.36, 0.239, 0.31, 0.062)
    for (let j = 0; j < 5; j++)
      box(wave, j === 0 ? lemon : ink, -0.445 + j * 0.067, -0.106, 0, 0.032, 0.244, 0.33, 0.014)
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++)
        tube(root, j === 1 ? lemon : c, 0.29 + j * 0.086, 0.016, side * 0.126, 0.037, 0.165)
  } else if (index === 4) {
    box(root, c, 0.091, 0.11, 0, 0.58, 0.096, 0.223, 0.024)
    box(root, ink, 0.26, -0.21, 0, 0.28, 0.32, 0.158).rotation.z = 0.28
    for (const side of [-1, 1]) box(root, cyan, 0.32, 0.166, 0.088 * side, 0.064, 0.042, 0.031, 0.008)
  } else if (index === 5) {
    tube(root, metal, -0.006, -0.134, 0, 0.189, 0.377, 'z')
    for (const side of [-1, 1]) {
      tube(root, c, -0.006, -0.134, 0.2 * side, 0.149, 0.039, 'z')
      tube(root, lemon, -0.006, -0.134, 0.227 * side, 0.082, 0.017, 'z')
      tube(root, c, 0.412, 0, 0.11 * side, 0.075, 0.312, 'x')
    }
    tube(root, c, -0.661, 0.02, 0, 0.145, 0.059, 'x')
  } else if (index === 6) {
    for (const side of [-1, 1]) {
      box(root, c, -0.464, 0.008, side * 0.207, 0.32, 0.059, 0.18, 0.014).rotation.y = side * 0.55
      for (let j = 0; j < 4; j++)
        box(
          root,
          j % 2 ? ink : lemon,
          0.2 + j * 0.077,
          0,
          side * 0.128,
          0.082,
          0.19,
          0.06,
          0.008,
        ).rotation.z = 0.22
    }
    tube(root, c, 0.533, 0, 0, 0.152, 0.178, 'x')
  } else {
    for (const side of [-1, 1]) {
      const peel = group(root, 0, 0, 0.14 * side)
      limb(peel, lemon, [-0.59, 0, 0], [-0.29, -0.11, 0.067 * side], 0.084)
      limb(peel, lemon, [-0.29, -0.11, 0.067 * side], [0.13, -0.044, 0.054 * side], 0.083)
      limb(peel, 0x61d872, [0.13, -0.044, 0.054 * side], [0.32, 0.086, 0.026 * side], 0.058)
      orb(peel, ink, -0.384, -0.056, 0.142 * side, 0.021, 0.034, 0.013)
    }
    orb(root, lemon, -0.745, 0.04, 0, 0.115, 0.117, 0.12)
    box(root, c, 0.303, 0.048, 0, 0.216, 0.156, 0.261)
  }
  return root
}

export function mascot(skin = 0, weapon = 0, team?: number, paint?: number) {
  const root = new T.Group(),
    torso = group(root, 0, 0.68, 0)
  const coat = team === undefined ? [orange, 0x18c69e, 0xa075ff, 0xff436d][skin] : team ? 0xff3056 : 0x176dff
  const band = team === undefined ? [blue, 0x36457b, 0x602fce, 0x9b234c][skin] : coat
  const fur = [0xfffaef, 0xffecbe, 0xe9e3ff, 0xffdfdc][skin]
  const feet: T.Group[] = []
  for (const s of [-1, 1]) {
    const foot = group(root, s * 0.224, 0.48, 0)
    feet.push(foot)
    foot.rotation.y = s * 0.26
    limb(foot, ink, [0, 0.16, 0], [s * 0.085, -0.213, 0], 0.177)
    tube(foot, metal, s * 0.075, -0.146, 0, 0.18, 0.116)
    box(foot, coat, s * 0.084, -0.292, 0.051, 0.392, 0.28, 0.53, 0.122)
    box(foot, light, s * 0.084, -0.398, 0.072, 0.407, 0.14, 0.566, 0.064)
    box(foot, ink, s * 0.084, -0.452, 0.072, 0.385, 0.054, 0.535, 0.025)
    box(foot, ink, s * 0.084, -0.26, 0.177, 0.256, 0.208, 0.25, 0.055)
    for (let j = 0; j < 2; j++)
      box(foot, light, s * 0.084, -0.159 - j * 0.048, 0.205 + j * 0.055, 0.208, 0.027, 0.04, 0.012)
    box(foot, light, s * 0.273, -0.267, 0.058, 0.023, 0.076, 0.203, 0.01).rotation.x = 0.35
  }
  // Puffy jacket, harness, utility belt and sling pack.
  box(torso, ink, 0, 0.18, -0.302, 0.73, 0.761, 0.338, 0.118)
  box(torso, band, 0, 0.14, -0.442, 0.625, 0.52, 0.14, 0.057)
  orb(torso, coat, 0, 0.208, 0, 0.448, 0.47, 0.365)
  orb(torso, coat, 0, 0.457, -0.11, 0.542, 0.29, 0.434)
  box(torso, ink, 0, -0.046, 0, 0.81, 0.158, 0.61, 0.07)
  box(torso, metal, 0, -0.04, 0.315, 0.198, 0.128, 0.055, 0.015)
  box(torso, lemon, 0, -0.04, 0.35, 0.094, 0.058, 0.015, 0.006)
  for (const s of [-1, 1]) {
    box(torso, ink, s * 0.243, 0.32, 0.221, 0.127, 0.495, 0.128, 0.05).rotation.z = -s * 0.26
    box(torso, metal, s * 0.318, 0.004, 0.232, 0.19, 0.198, 0.164, 0.03)
    box(torso, ink, s * 0.318, 0.058, 0.309, 0.195, 0.07, 0.022, 0.01)
    box(torso, lemon, s * 0.318, 0.031, 0.33, 0.056, 0.043, 0.026, 0.01)
  }
  box(torso, ink, 0, 0.301, 0.297, 0.48, 0.32, 0.116, 0.072)
  box(torso, band, 0, 0.364, 0.356, 0.347, 0.086, 0.03, 0.015)
  const head = group(torso, 0, 0.916, 0),
    eyes: T.Mesh[] = []
  orb(head, fur, 0, 0, 0, 0.647, 0.544, 0.543)
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.298, 0.344, 0)
    ear.rotation.z = -s * (s === 1 ? 0.39 : 0.18)
    orb(ear, fur, 0, 0.239, 0, 0.148, 0.397, 0.125)
    orb(ear, 0xff9995, 0, 0.268, 0.089, 0.084, 0.278, 0.042)
    // Headset pads and ear stripes.
    tube(head, ink, s * 0.591, 0.02, -0.006, 0.248, 0.145, 'x')
    tube(head, band, s * 0.685, 0.02, -0.006, 0.219, 0.104, 'x')
    tube(head, ink, s * 0.742, 0.02, -0.006, 0.156, 0.022, 'x')
    for (let j = -1; j <= 1; j++)
      box(head, lemon, s * 0.758, 0.019, j * 0.06, 0.014, 0.124, 0.027, 0.006).rotation.x = -0.34
    const eye = orb(head, 0x10142c, s * 0.209, -0.034, 0.513, 0.046, 0.093, 0.031)
    eyes.push(eye)
    orb(head, 0xffffff, s * 0.209 - 0.009, 0.009, 0.54, 0.013)
    orb(head, 0xff947e, s * 0.335, -0.13, 0.442, 0.085, 0.036, 0.023)
    limb(head, ink, [s * 0.14, 0.088, 0.533], [s * 0.284, 0.14, 0.473], 0.027)
  }
  // Wrapped headband with bright piping.
  for (const [y, h, r, c] of [
    [0.245, 0.14, 0.585, band],
    [0.292, 0.032, 0.557, light],
    [0.178, 0.036, 0.629, ink],
  ]) {
    const bandMesh = mesh(
      head,
      geo(
        'band' + y,
        () => new T.CylinderGeometry(r - (0.052 * h) / 0.14, r + (0.043 * h) / 0.14, h, coarse ? 16 : 64),
      ),
      c,
      0,
      y,
      0,
    )
    bandMesh.scale.z = 0.879
  }
  for (let j = -1; j <= 1; j++)
    box(head, lemon, j * 0.052, 0.249, 0.516, 0.032, 0.1, 0.021, 0.006).rotation.z = -0.34
  orb(head, ink, 0, -0.122, 0.528, 0.041, 0.026, 0.021)
  for (const s of [-1, 1]) limb(head, ink, [0, -0.142, 0.53], [s * 0.061, -0.178, 0.507], 0.012)
  const tape = group(head, 0.331, -0.216, 0.396)
  tape.rotation.set(0.36, 0.47, 0.45)
  box(tape, 0xf2ac58, 0, 0, 0, 0.156, 0.058, 0.025, 0.016)
  box(tape, 0xffdb94, 0, 0, 0.012, 0.063, 0.057, 0.012, 0.005)
  const arm = group(torso, 0.43, 0.389, 0.016)
  limb(arm, coat, [0, 0, 0.012], [0.115, -0.324, 0.176], 0.178)
  limb(arm, coat, [0.112, -0.319, 0.179], [-0.035, -0.303, 0.407], 0.159)
  const left = group(torso, -0.433, 0.392, 0)
  limb(left, coat, [0, 0, 0], [-0.079, -0.334, 0.219], 0.181)
  limb(left, coat, [-0.079, -0.334, 0.211], [0.07, -0.284, 0.485], 0.157)
  const held = group(torso, 0, 0.215, 0.546)
  held.rotation.z = -0.355
  held.rotation.y = -0.29
  const gun = blaster(weapon, paint ?? (weapon === 0 ? 0xff9b19 : undefined))
  gun.scale.multiplyScalar(1.39)
  held.add(gun)
  for (const s of [-1, 1]) {
    const x = s * 0.364
    orb(held, ink, x, -0.14, 0.011, 0.157, 0.16, 0.183)
    for (let j = 0; j < 3; j++) orb(held, metal, x + (j - 1) * 0.066, -0.14, 0.144, 0.047, 0.086, 0.052)
  }
  return {
    root,
    head,
    torso,
    feet,
    held,
    eyes,
    animate(t: number, walk = 0, wave = 0) {
      const bob = Math.sin(t * 2.6) * 0.017
      torso.position.y = 0.68 + bob + walk * Math.abs(Math.sin(t * 10)) * 0.052
      torso.rotation.y = Math.sin(t * 1.6) * 0.052 + wave * Math.sin(t * 12) * 0.32
      head.rotation.z = Math.sin(t * 1.7) * 0.046 + wave * 0.24
      head.rotation.y = Math.sin(t * 0.91) * 0.132
      held.rotation.z = -0.355 + bob * 1.7 + wave * Math.sin(t * 9) * 0.56
      eyes.forEach((e) => (e.scale.y = t % 4.8 < 0.105 ? 0.012 : 0.093))
      feet.forEach((f, j) => (f.rotation.x = walk * Math.sin(t * 10 + j * Math.PI) * 0.59))
      torso.scale.y = 1 + wave * Math.sin(t * 14) * 0.09
    },
  }
}
export function cleanup() {
  for (const g of geos.values()) g.dispose()
  for (const m of mats.values()) m.dispose()
  geos.clear()
  mats.clear()
}
