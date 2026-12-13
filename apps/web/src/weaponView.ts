import * as T from 'three'
import { gear, Key } from '../../../packages/game-config/index.ts'
import type { Player } from '../../../packages/simulation/index.ts'
import { bezel, blaster, box, group, ink, metal, orb, lemon, light, tube } from './models.ts'

export const hipFov = 76
const centerY = 0.19,
  centerZ = 0.157,
  eyeDistance = 0.277
const innerRadius = 0.061,
  frontDepth = 0.024
export const aimFov = (index: number) => (index === 2 ? 17.76 : 54)

const housingFov = (index: number) => (index === 2 ? 31 : aimFov(index))
const tangent = (fov: number) => Math.tan(T.MathUtils.degToRad(fov / 2))
// CSS and WebGL share one projection, independent of render scale and aspect ratio.
export function apertureHeight(index: number) {
  return (100 * innerRadius) / ((eyeDistance + frontDepth) * tangent(housingFov(index)))
}
export function aiming(p: Player, carrying: boolean) {
  return !!(p.flags & Key.Ads) && !!p.hp && !p.reload && !p.ride && !carrying && p.stance !== 3
}

// The first-person housing is independent of the exterior model's length and tilt.
function sight(parent: T.Group, color: number, index: number) {
  const frame = group(parent, 0, centerY, centerZ)
  bezel(frame, ink, [
    [0.067, -frontDepth],
    [0.071, -0.016],
    [0.071, 0.017],
    [0.067, 0.023],
    [0.054, 0.023],
    [0.053, 0.018],
    [innerRadius, -frontDepth],
  ])
  bezel(frame, color, [
    [0.069, -0.015],
    [0.072, -0.012],
    [0.072, -0.004],
    [0.069, -0.002],
  ])
  bezel(frame, metal, [
    [0.067, 0.022],
    [0.064, 0.025],
    [0.056, 0.025],
    [0.054, 0.022],
  ])
  bezel(frame, 0x5eeaff, [
    [0.0619, 0.0248],
    [0.0615, 0.0253],
    [0.0608, 0.0253],
    [0.06, 0.0248],
  ])
  box(frame, ink, 0, -0.095, -0.01, 0.088, 0.055, 0.085, 0.009)
  box(frame, metal, 0, -0.098, 0.034, 0.068, 0.026, 0.009, 0.003)
  for (let i = -1; i <= 1; i++)
    box(frame, color, 0.013 * i, -0.098, 0.039, 0.007, 0.012, 0.003, 0.001).rotation.z = -0.33
  if (index === 2) {
    tube(frame, metal, 0, 0.078, 0, 0.019, 0.028)
    tube(frame, color, 0, 0.094, 0, 0.02, 0.009)
    for (let j = 0; j < 12; j++) {
      const ring = group(frame)
      ring.rotation.z = (j * Math.PI) / 6
      box(ring, j % 3 ? color : light, 0, 0.065, 0.025, 0.004, 0.009, 0.003, 0)
    }
  }
  if (index === 6 || index === 3) {
    for (let j = 0; j < 8; j++) {
      const ring = group(frame)
      ring.rotation.z = (j * Math.PI) / 4 + Math.PI / 8
      box(ring, index === 6 && j % 2 ? lemon : color, 0, 0.074, 0, 0.057, 0.014, 0.052, 0.005)
    }
  }
  for (const side of [-1, 1]) {
    if (index === 7) {
      const fin = group(frame, side * 0.05, 0.06, 0)
      fin.rotation.z = -side * 0.48
      orb(fin, lemon, 0, 0.014, 0, 0.014, 0.035, 0.014)
      orb(fin, 0x6dce44, 0, 0.043, 0, 0.01, 0.011, 0.01)
    }
    if (index === 0 || index === 1) {
      const wing = group(frame, side * 0.058, index === 0 ? -0.048 : 0.048, 0)
      wing.rotation.z = side * (index === 0 ? -0.7 : 0.7)
      box(wing, color, 0, 0, 0, 0.018, index === 1 ? 0.055 : 0.072, 0.056, 0.006)
      box(wing, light, 0, 0, 0.028, 0.009, 0.022, 0.002, 0)
    }
    if (index === 5) {
      for (let j = 0; j < 3; j++) {
        box(frame, metal, side * 0.079, 0.028 * (j - 1), 0, 0.027, 0.024, 0.055, 0.005)
        box(frame, j === 1 ? lemon : color, side * 0.079, 0.028 * (j - 1), 0.028, 0.017, 0.013, 0.003, 0)
      }
    }
    box(frame, ink, side * 0.072, 0, 0, 0.022, 0.034, 0.04, 0.006)
    box(frame, color, side * 0.076, 0, 0, 0.006, 0.033, 0.041, 0.002)
  }
}

export function weaponView(index: number, paint?: number) {
  const root = new T.Group(),
    pivot = group(root, 0, 0, centerZ)
  const body = blaster(index, paint, false)
  body.position.z = -centerZ
  body.rotation.y = -Math.PI / 2
  body.scale.multiplyScalar(0.58)
  pivot.add(body)
  const scoped = !!gear[index].mag && index !== 4
  if (scoped) sight(root, paint ?? gear[index].color, index)
  const action = body.getObjectByName(index === 2 ? 'bolt' : 'pump')
  return { root, pivot, scoped, index, action }
}

// Normalised to the server's cooldown. No timer survives switching or leaving.
export function cyclePose(index: number, remaining: number) {
  const progress = 1 - remaining / gear[index].delay
  if ((index !== 2 && index !== 3) || progress <= 0 || progress >= 1) return { slide: 0, roll: 0, tilt: 0 }
  const wave = (a: number, b: number, c: number, d: number) =>
    T.MathUtils.smoothstep(progress, a, b) - T.MathUtils.smoothstep(progress, c, d)
  return index === 2
    ? {
        slide: 0.159 * wave(0.24, 0.43, 0.51, 0.69),
        roll: 0.55 * wave(0.1, 0.245, 0.69, 0.82),
        tilt: wave(0.06, 0.25, 0.72, 0.93),
      }
    : { slide: 0.246 * wave(0.11, 0.41, 0.48, 0.74), roll: 0, tilt: wave(0.06, 0.34, 0.56, 0.86) }
}

// Keep the frame on the camera axis at full focus, even during motion and recoil.
export function poseWeapon(
  arms: T.Group,
  model: ReturnType<typeof weaponView>,
  focus: number,
  step: number,
  recoil: number,
  reload: number,
  cycle = cyclePose(model.index, 0),
) {
  const { index, pivot, scoped } = model
  if (model.action) {
    model.action.position.x = cycle.slide
    model.action.rotation.x = -cycle.roll
  }
  const lift = gear[index].mag ? focus : 0
  const sway = (1 - lift) * step
  const kick = (1 - lift) * recoil
  arms.position.set(
    (1 - lift) * 0.23 + sway,
    T.MathUtils.lerp(scoped ? -0.26 : -0.21, scoped ? -centerY : -0.17, lift) - reload * 0.16 + sway * 0.55,
    T.MathUtils.lerp(-0.52, -eyeDistance - centerZ, lift) + kick * 0.08,
  )
  arms.rotation.set(
    reload * (0.46 + index * 0.035) + kick * 0.15,
    (1 - lift) * 0.065,
    reload * -0.7 + (index >= 8 ? recoil * 1.6 : 0),
  )
  // Project the view model through its own effective FOV without a second render pass.
  const k = T.MathUtils.lerp(1, tangent(aimFov(index)) / tangent(housingFov(index)), lift)
  arms.scale.set(k, k, 1)
  arms.position.x = arms.position.x * k - cycle.tilt * (index === 2 ? 0.064 : 0.014)
  arms.position.y = arms.position.y * k + cycle.tilt * 0.035
  arms.position.z -= cycle.tilt * 0.075
  arms.rotation.z += cycle.tilt * (index === 2 ? -0.44 : -0.57)
  arms.rotation.x += cycle.tilt * 0.09
  pivot.rotation.x = -lift * (scoped ? 0.23 : 0.09) + recoil * lift * 0.018
}
