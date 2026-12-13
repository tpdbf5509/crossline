import * as T from 'three'
import { blocks } from '../../../../packages/game-config/maps.ts'
import { direction, exterior, probe, skyDome } from './sky.ts'
import { Workshop } from './kit.ts'
import { gym, equipment } from './gym.ts'
import { shell, doors, glazing } from './shell.ts'
import { interiors } from './interiors.ts'

export function school(scene: T.Scene, weather: number) {
  const art = new Workshop(),
    breakable = new Map<number, T.Group>()
  const sky = skyDome(scene, weather)
  scene.fog = new T.Fog(
    [0xb7e5ff, 0xfab78e, 0x173066, 0xb7cbd6][weather],
    weather === 3 ? 15 : 24,
    weather === 3 ? 79 : 109,
  )
  const env = probe(weather)
  // Only glossy surfaces need a prefiltered probe. Matte walls and cloth
  // use the hemisphere and directional fill without extra cubemap fetches.
  const polished = [art.mat.maple, art.mat.steel, art.mat.pane]
  for (const mat of polished) mat.envMap = env
  const exposure = [0.32, 0.28, 0.21, 0.25][weather]
  for (const mat of polished) mat.envMapIntensity = exposure
  const power = [1.43, 1.25, 1.12, 1.42][weather]
  const hemi = new T.HemisphereLight([0xe8f2ff, 0xffe7da, 0xb2cfff, 0xdbeeff][weather], 0xe3c3ad, power)
  const fill = new T.DirectionalLight(weather === 2 ? 0x91bfff : 0xb2d5ff, weather === 2 ? 0.53 : 0.44)
  fill.position.set(-4, 6, 3)
  const sun = new T.DirectionalLight(
    [0xffe1ad, 0xff9350, 0x86acff, 0xfffaff][weather],
    [3.7, 3.75, 0.93, 0.63][weather],
  )
  sun.position.copy(direction(weather))
  sun.castShadow = true
  sun.shadow.autoUpdate = false
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -39, right: 39, top: 31, bottom: -31, near: 0.1, far: 110 })
  sun.shadow.bias = -0.00014
  sun.shadow.normalBias = 0.022
  sun.shadow.radius = 2
  const lamps = [new T.PointLight(0xffd198, 7.3, 7), new T.PointLight(0xffe3b8, 9, 7)]
  scene.add(sun, hemi, fill, ...lamps)
  art.build(scene, (k) => shell(k, blocks))
  art.build(scene, gym)
  const outside = new T.Group()
  scene.add(outside)
  art.build(outside, (k) => exterior(k, weather === 2))
  outside.traverse((m) => {
    m.receiveShadow = m.castShadow = false
    m.renderOrder = 5
  })
  interiors(art, scene, blocks)
  for (const [id, b] of blocks.entries()) {
    if (b.hp === 0 && b.kind !== 'pad') continue
    const group = new T.Group()
    scene.add(group)
    if (b.hp) breakable.set(id, group)
    art.build(group, (k) => {
      if (b.kind === 'glass') glazing(k, b)
      else if (b.kind === 'door') k.at(b.x, 0, b.z, 0, () => doors(k))
      else equipment(k, b)
    })
  }
  art.clear()
  let rain: T.Points<T.BufferGeometry, T.PointsMaterial> | undefined
  if (weather === 3) {
    const data = new Float32Array(5200 * 3)
    for (let i = 0; i < data.length; i += 3) {
      const x = (Math.random() - 0.5) * 80,
        z = (Math.random() - 0.5) * 90
      data[i] = x
      data[i + 1] = Math.random() * 18
      data[i + 2] = Math.abs(x) > 22 || Math.abs(z) > 30 ? z : Math.sign(z) * (31 + Math.random() * 12)
    }
    rain = new T.Points(
      new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(data, 3)),
      new T.PointsMaterial({ color: 0xe7f8ff, size: 0.047, transparent: true, opacity: 0.7 }),
    )
    scene.add(rain)
  }
  let shadowState = ''
  function locate(cam: T.Camera) {
    const { x, z } = cam.position
    for (const r of art.rooms) {
      const inWing = Math.abs(r.x) > 15
      const visible =
        (!inWing || (x * Math.sign(r.x) > 1.5 && z * Math.sign(r.z) > -3)) &&
        (x - r.x) ** 2 + (z - r.z) ** 2 < r.range ** 2
      if (visible !== r.root.visible) {
        r.root.visible = visible
        sun.shadow.needsUpdate = true
      }
    }
    // Only illuminate the closest pair of ceiling banks, independently of room count.
    const side = Math.abs(x) > 12,
      wing = Math.abs(z) > 8 && Math.abs(z) < 20
    const fx = side && wing ? Math.sign(x) * 18.1 : 0
    const fz = side && wing ? Math.sign(z) * 13.8 : Math.abs(z) > 18 ? Math.sign(z) * 23 : 0
    for (const [i, light] of lamps.entries()) {
      const interior = Math.min(Math.abs(x) - 12, Math.abs(z) - 8, 20 - Math.abs(z))
      const fade = fx ? Math.min(1, interior) : Math.min(1, Math.abs(Math.abs(z) - 18), -interior)
      light.intensity = Math.max(0, fade) * (fx ? 5.2 : 8.4) * (weather === 2 ? 1.65 : 1)
      light.position.set(
        fx + (fx ? 0 : i ? 5 : -5),
        fx ? 3.01 : fz ? 4.9 : 8,
        fz + (fx ? (i ? 2.8 : -2.8) : 0),
      )
    }
  }
  return {
    breakable,
    locate,
    update(dt: number, dark: boolean, casters = '', cam?: T.Camera) {
      if (cam) locate(cam)
      if (shadowState !== casters || !sun.shadow.map) {
        sun.shadow.needsUpdate = true
        shadowState = casters
      }
      sun.visible = fill.visible = !dark
      hemi.intensity = dark ? 0.34 : power
      for (const mat of polished) mat.envMapIntensity = dark ? 0.04 : exposure
      for (const l of lamps) l.visible = !dark
      sky.update(dt)
      if (rain) {
        const p = rain.geometry.attributes.position
        for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) + 18 - dt * 12) % 18)
        p.needsUpdate = true
      }
    },
    dispose() {
      art.dispose()
      breakable.clear()
      sky.dispose()
      sun.shadow.dispose()
      env.dispose()
      rain?.geometry.dispose()
      rain?.material.dispose()
    },
  }
}
