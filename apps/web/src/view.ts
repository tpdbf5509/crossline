import { distantModel } from './models.ts'
import { cyclePose, aiming, aimFov, apertureHeight, hipFov, poseWeapon, weaponView } from './weaponView.ts'
import { RigCache } from './rig.ts'
import * as T from 'three'
import { campus } from './court.ts'
import { group, box, orb, tube, mascot, light, lemon, ink, metal, blaster, orange } from './models.ts'
import { renderer } from './render.ts'
import { $, prefs } from './ui.ts'
import { chassis } from './vehicles.ts'
import { CameraMotion } from './motion.ts'
import {
  HP,
  layouts,
  gear,
  paints,
  Key as K,
  type Ride,
  type Prop,
  type Objective,
  type LiveMode,
  station,
  controlPoints,
  itemSpots,
} from '../../../packages/game-config/index.ts'
import {
  dir,
  pelletDirection,
  type Arena,
  eye,
  height,
  type Player,
  type XYZ,
} from '../../../packages/simulation/index.ts'
import { tone, shoot, listener } from './audio.ts'
export type Member = {
  team?: number
  id: number
  paint: number
  name: string
  skin: number
  spec: boolean
  ready: boolean
  online: boolean
}
type Body = ReturnType<typeof mascot>
export class View {
  goals = new T.Group()
  goalResource?: T.RingGeometry
  goalsKey = ''
  objectives(mode: LiveMode, d: Objective) {
    const key = [mode, d.owners, d.radius, d.items, d.installed].join()
    if (key === this.goalsKey) return
    this.goalsKey = key
    this.scene.add(this.goals)
    this.goals.clear()
    const ring = ([x, z]: number[], r: number, c: number) => {
      const circle = new T.Mesh((this.goalResource ??= new T.RingGeometry(0.94, 1, 64)), matFor(c))
      circle.rotation.x = -Math.PI / 2
      circle.scale.setScalar(r)
      circle.position.set(x, 0.038, z)
      this.goals.add(circle)
    }
    if (mode === 'control')
      controlPoints.forEach((p, i) => ring(p, 3.1, [lemon, 0x228aff, 0xff3656][d.owners[i] + 1]))
    if (mode === 'device') {
      ring(station, 3, d.installed ? orange : lemon)
      box(this.goals, d.installed ? orange : light, station[0], 0.37, station[1], 0.44, 0.74, 0.44, 0.073)
      orb(this.goals, lemon, station[0], 0.94, station[1], 0.2)
    }
    if (mode === 'royale') {
      ring([0, 0], d.radius, orange)
      d.items.forEach((w, i) => {
        if (w < 0) return
        const [x, z] = itemSpots[i]
        ring(itemSpots[i], 1, lemon)
        const item = blaster(w)
        item.position.set(x, 0.66, z)
        this.goals.add(item)
      })
    }
  }
  items = new Map<number, { data: Prop; obj: T.Group }>()
  prop(data: Prop) {
    let entry = this.items.get(data.id)
    if (!entry) {
      const obj = new T.Group()
      if (data.kind < 2) {
        const w = data.kind === 1 ? 1.55 : 0.62
        box(obj, 0xd28a48, 0, data.kind === 1 ? 0.27 : 0.04, 0, w, 0.115, 0.68)
        if (!data.kind) box(obj, 0xd28a48, 0, 0.35, 0.315, 0.62, 0.591, 0.079)
        for (const s of [-1, 1])
          for (const k of [-1, 1])
            box(obj, metal, s * (w / 2 - 0.073), -0.19, k * 0.26, 0.068, data.kind ? 0.87 : 0.5, 0.06)
      } else if (data.kind === 2) {
        tube(obj, metal, 0, -0.08, 0, 0.337, 0.825)
        tube(obj, light, 0, 0.307, 0, 0.355, 0.072)
        tube(obj, ink, 0, 0.35, 0, 0.302, 0.02)
      } else {
        tube(obj, 0xf83239, 0, -0.13, 0, 0.171, 0.719)
        tube(obj, light, 0, -0.1, 0, 0.176, 0.24)
        tube(obj, ink, 0, 0.246, 0, 0.094, 0.104)
        box(obj, ink, 0, 0.365, 0, 0.41, 0.082, 0.09)
      }
      entry = { obj, data }
      this.items.set(data.id, entry)
      this.scene.add(obj)
    }
    entry.data = data
    entry.obj.position.set(data.x, data.y, data.z)
  }
  foam(o: XYZ, v: XYZ) {
    tone(440, 0.25, 0.055, 'triangle')
    for (let i = 0; i < 16; i++) {
      const p = this.particle(o, light, 0.59, 0.136)
      p.v.randomDirection().multiplyScalar(1.4).addScaledVector(v, 7)
    }
  }
  cars = new Map<number, { car: Ride; obj: ReturnType<typeof chassis> }>()
  cameraMotion = new CameraMotion()
  streaks = $('#speed-lines')
  tight = false
  rigs = new RigCache()
  scene = new T.Scene()
  cam = new T.PerspectiveCamera(hipFov, 1, 0.035, 164)
  court: ReturnType<typeof campus>
  bodies = new Map<number, { model: Body; key: string }>()
  arms = group(this.cam)
  flash: T.Mesh<T.BufferGeometry, T.Material> = orb(this.arms, lemon, 0, 0.08, -0.95, 0.121)
  hands: T.Group[] = []
  cycling = -1
  lastSlide = 0
  current?: ReturnType<typeof weaponView>
  focus = 0
  walkFov = hipFov
  scope = $('#scope')
  recoil = 0
  shake = 0
  bob = 0
  hurt = 0
  mark = 0
  streak = 0
  engineAt = 0
  remoteAt = 0
  lastStep = 0
  lastBeat = 0
  pool = Array.from({ length: 144 }, () => ({
    obj: box(this.scene, lemon, 0, 0, 0, 1, 1, 1, 0),
    v: new T.Vector3(),
    life: 0,
    gravity: 0,
  }))
  cursor = 0
  puddles: { obj: T.Object3D; until: number }[] = []
  constructor(
    weather: number,
    public map = 0,
  ) {
    this.court = campus(this.scene, weather, map)
    this.scene.add(this.cam)
    this.flash.material = new T.MeshBasicMaterial({ color: 0xffea71 })
    for (const s of [-1, 1]) {
      const hand = group(this.arms, s * 0.061, -0.113, s * 0.18)
      this.hands.push(hand)
      orb(hand, ink, 0, 0, 0, 0.083, 0.089, 0.12)
      box(hand, orange, 0.01, -0.061, 0.14, 0.145, 0.142, 0.245, 0.065).rotation.x = 0.36
      for (let j = -1; j <= 1; j++) orb(hand, metal, s * 0.044, 0.026, j * 0.04, 0.046, 0.045, 0.027)
    }
  }
  car(car: Ride) {
    let prop = this.cars.get(car.type)
    if (!prop) {
      prop = { car, obj: chassis(car.type, this.rigs.material) }
      this.cars.set(car.type, prop)
      this.scene.add(prop.obj)
    }
    prop.car = car
    prop.obj.position.set(car.x, car.y, car.z)
    prop.obj.rotation.y = car.yaw
  }
  particle(o: XYZ, color: number, duration: number, size: number, gravity = 0) {
    const p = this.pool[this.cursor++ % this.pool.length]
    p.life = duration
    p.obj.position.copy(o)
    p.obj.rotation.set(0, 0, 0)
    p.obj.scale.setScalar(size)
    p.obj.material = matFor(color)
    p.gravity = gravity
    p.v.set(0, 0, 0)
    return p
  }
  soundAt(o: XYZ, w: number) {
    shoot(w, o)
  }
  localFire(w: number) {
    shoot(w)
    this.recoil = 1
    if (w < 8) {
      const p = this.particle(this.cam.localToWorld(new T.Vector3(0.26, -0.16, -0.4)), lemon, 0.48, 0.025, 9)
      p.v.set(1.4, 1.4, 0.12).applyQuaternion(this.cam.quaternion)
      p.obj.scale.y *= 2.1
    }
  }
  shot(o: XYZ, end: XYZ, w: number, local: boolean, wall: number, arena?: Arena) {
    if (!local) this.soundAt(o, w)
    if (w >= 8) return
    const v = new T.Vector3().copy(end).sub(o)
    if (w === 6 || w === 7) {
      const p = this.particle(o, lemon, 3, 0.21)
      p.v
        .copy(v)
        .normalize()
        .multiplyScalar(w === 6 ? 28 : 19)
      return
    }
    const count = gear[w].pellets
    const distance = v.length()
    if (!distance) return
    const axis = v.normalize()
    const tip = new T.Vector3()
    // Trim the near-camera section. Otherwise a line through the eye projects
    // across the entire lower screen and the individual trails overlap.
    const origin = new T.Vector3().copy(o)
    const fan = count > 1 && local
    if (fan) this.flash.getWorldPosition(origin)
    const start = new T.Vector3()
    for (let i = 0; i < count; i++) {
      const direction = pelletDirection(axis, i, count)
      // Only the server resolves player hits. Clip cosmetic side trails against scenery.
      const surface = i && arena ? arena.ray(o, direction, wall >= 0 ? gear[w].range : distance) : undefined
      tip.copy(o).addScaledVector(direction, surface?.distance ?? distance)
      const length = surface?.distance ?? distance
      start.copy(origin)
      if (fan) start.lerp(tip, T.MathUtils.clamp(2 / length, 0.14, 0.65))
      const width = fan ? T.MathUtils.clamp(length * 0.0016, 0.011, 0.027) : count > 1 ? 0.012 : 0.018
      const p = this.particle(start, lemon, count > 1 ? 0.105 : 0.062, width)
      p.obj.position.lerp(tip, 0.5)
      p.obj.scale.z = start.distanceTo(tip)
      p.obj.lookAt(tip)
      if (fan) this.particle(tip, light, 0.105, Math.min(0.095, length * 0.008))
      if ((surface?.block ?? wall) >= 0)
        this.particle(tip, ink, count > 1 ? 1.5 : 3, count > 1 ? 0.044 : 0.067)
    }
  }
  burst(o: XYZ, w: number) {
    if (w === 7) {
      this.puddle(o)
      tone(810, 0.32)
      return
    }
    const distance = this.cam.position.distanceTo(o)
    this.shake = Math.max(0, 0.55 - distance * 0.055)
    tone(123, 0.69, 0.6, 'sawtooth', o)
    if (prefs.ringing && distance < 6) tone(1370, 0.64, 0.038)
    for (let k = 0; k < 24; k++)
      this.particle(o, k % 2 ? orange : lemon, 0.58, 0.22, 12)
        .v.randomDirection()
        .multiplyScalar(7)
  }
  puddle(o: XYZ) {
    this.puddles.push({
      obj: orb(this.scene, lemon, o.x, 0.035, o.z, 1.86, 0.028, 1.86),
      until: performance.now() + 5000,
    })
  }
  break(id: number, fx = true) {
    const m = this.court.breakable.get(id)
    if (!m) return
    m.visible = false
    if (fx) {
      const b = layouts[this.map][id]
      tone(b.kind === 'glass' ? 1940 : 160, 0.25, 0.12, 'triangle')
      for (let j = 0; j < 13; j++)
        this.particle(b, b.kind === 'glass' ? 0xc4f4ff : orange, 0.54, 0.118, 15)
          .v.randomDirection()
          .multiplyScalar(5)
    }
  }
  draw(
    t: number,
    dt: number,
    me: Player,
    players: Map<number, Player>,
    roster: Member[],
    chaos: number,
    spec: boolean,
    ffa: boolean,
    arena?: Arena,
    look: { yaw: number; pitch: number } = me,
  ) {
    const cam = this.cam,
      time = t / 1000
    for (const entry of this.cars.values()) {
      entry.obj.visible = true
      const driver = entry.car.driver === me.id ? me : players.get(entry.car.driver)
      if (driver) {
        entry.obj.position.set(driver.x, driver.y, driver.z)
        entry.obj.rotation.y = driver.yaw
      }
    }
    players.set(me.id, me)
    let carrying = false
    for (const { data, obj } of this.items.values()) {
      if (data.owner) {
        const owner = players.get(data.owner)
        if (owner) {
          if (data.owner === me.id) carrying = true
          const q = eye(owner)
          obj.position.set(
            q.x - 0.92 * Math.sin(owner.yaw) + 0.31 * Math.cos(owner.yaw),
            q.y - 0.49,
            q.z - 0.92 * Math.cos(owner.yaw) - 0.31 * Math.sin(owner.yaw),
          )
          obj.rotation.set(0, owner.yaw, 0)
        }
      } else if (data.air) {
        obj.rotation.x += dt * 6
        obj.position.addScaledVector(new T.Vector3(data.vx, data.vy, data.vz), dt)
      } else obj.rotation.set(0, 0, 0)
    }
    for (const [id, entry] of this.bodies)
      if (!players.has(id)) {
        this.scene.remove(entry.model.root)
        this.bodies.delete(id)
      }
    for (const p of players.values()) {
      if (p.id === me.id && !me.ride) {
        const local = this.bodies.get(p.id)
        if (local) local.model.root.visible = false
        continue
      }
      if (p.hp && p.ground && p.flags & 15 && t > this.remoteAt && !p.ride && !(p.flags & K.Slow)) {
        tone(Math.abs(p.x) > 15 ? 162 : 108, 0.13, 0.23, 'triangle', p)
        this.remoteAt = t + 112
      }
      const skin = roster.find((m) => m.id === p.id)?.skin || 0
      const paint = roster.find((s) => s.id === p.id)?.paint ?? 0
      let item = this.bodies.get(p.id)
      const far = Math.hypot(p.x - me.x, p.z - me.z) > (item?.key.endsWith('far') ? 6 : 8)
      const key = [p.weapon, ffa ? 1 : p.team, skin, paint, far ? 'far' : 'near'].join()
      if (!item || item.key !== key) {
        if (item) this.scene.remove(item.model.root)
        const model = () => mascot(skin, p.weapon, ffa ? 1 : p.team, paints[paint])
        item = { model: far ? distantModel(model) : model(), key }
        this.rigs.apply(item.model, key)
        this.bodies.set(p.id, item)
        this.scene.add(item.model.root)
      }
      const { root, head, torso } = item.model
      root.visible = true
      root.position.set(p.x, p.y + (p.ride ? 0.15 : 0), p.z)
      root.rotation.y = p.yaw + Math.PI
      root.scale.set(0.74, p.ride ? 0.665 : height(p) / 2.12, 0.74)
      root.rotation.z = p.hp ? 0 : Math.min(1.51, (192 - p.dead) * 0.097)
      if (!p.hp) {
        root.position.y += 0.48
        root.position.x += 0.36 * Math.sin(time * 20)
      }
      torso.rotation.z = -p.lean * 0.67
      torso.rotation.x = p.hp ? -p.pitch * 0.38 : 0
      head.scale.setScalar(chaos === 1 ? 1.64 : 1)
      item.model.animate(time, +!!(p.flags & 15), +!!(p.flags & K.Emote))
    }
    this.rigs.releaseExcept(new Set([...this.bodies.values()].map((i) => i.key)), 2)
    const ads = aiming(me, carrying),
      run = !me.ride && !ads && me.flags & K.Run && me.flags & 15
    this.bob = T.MathUtils.lerp(
      this.bob,
      !me.ride && me.flags & 15 && me.ground ? 0.022 : 0,
      Math.min(1, dt * 13),
    )
    const step = Math.sin(time * (run ? 17 : 12)) * this.bob
    if (this.bob > 0.01 && t - this.lastStep > (run ? 280 : 425) && me.hp) {
      this.lastStep = t
      tone(Math.abs(me.x) > 15 ? 162 : 108, 0.11, me.flags & K.Slow ? 0.04 : 0.18, 'triangle')
    }
    if (me.hp && me.hp < HP * 0.26 && t - this.lastBeat > 820) {
      this.lastBeat = t
      tone(92, 0.34, 0.33)
    }
    if (me.ride && t > this.engineAt) {
      tone(64 + me.ride * 4 + Math.abs(me.travel) * 5, 0.25, 0.124, 'triangle')
      this.engineAt = t + 118
    }
    const pov = eye(me),
      shake = ((this.shake + this.hurt * 0.2) * prefs.shake) / 100
    const pitch = me.ride && look === me ? -0.31 : look.pitch
    const back = me.ride ? new T.Vector3().copy(dir(look.yaw, pitch)).negate() : undefined
    const clearance = back && arena ? arena.cameraDistance(pov, back, 4.46) : 4.46
    const motion = this.cameraMotion.sample(me, dt, prefs.shake, clearance)
    if (motion.landed && !spec) {
      tone(98, 0.14, 0.2 * motion.landed, 'triangle')
      tone(52, 0.19, 0.17 * motion.landed)
    }
    const rush = !me.hp || ads || spec ? 0 : motion.rush
    this.streaks.hidden = rush < 0.04
    if (!this.streaks.hidden) this.streaks.style.opacity = String(rush)
    listener(pov, look.yaw, pitch)
    cam.position.set(pov.x, pov.y + step - motion.dip, pov.z)
    cam.rotation.set(
      me.pitch + me.kick * 0.00018 + this.recoil * 0.022 + (Math.random() - 0.5) * shake * 0.18,
      me.yaw,
      step * 0.48 + shake * 0.044 - me.lean * 0.27,
      'YXZ',
    )
    if (back) {
      cam.position.copy(pov).addScaledVector(back, motion.distance)
      cam.rotation.set(pitch, look.yaw, 0, 'YXZ')
      this.tight = motion.distance < (this.tight ? 1.44 : 1.27)
      if (this.tight) {
        const local = this.bodies.get(me.id),
          ride = this.cars.get(me.ride)
        if (local) local.model.root.visible = false
        if (ride) ride.obj.visible = false
      }
    } else this.tight = false
    if (me.weapon !== this.current?.index) {
      this.current?.root.removeFromParent()
      this.current = weaponView(me.weapon, paints[roster.find((s) => s.id === me.id)?.paint ?? 0])
      this.arms.add(this.current.root)
      this.arms.traverse((m) => {
        m.castShadow = false
      })
      this.scope.style.width = apertureHeight(me.weapon) + 'vh'
      this.scope.dataset.type = me.weapon === 2 ? 'precision' : 'standard'
      this.focus = 0
    }
    const model = this.current
    this.arms.visible = !carrying && !!me.hp && !spec && !me.ride
    this.focus = T.MathUtils.clamp(this.focus + dt * (ads ? 7 : -9), 0, 1)
    if (!me.hp || me.ride || carrying || me.stance === 3) this.focus = 0
    if (!me.hp || me.ride || me.weapon !== this.cycling || (!me.delay && this.lastSlide > 0))
      this.cycling = -1
    const cycle = cyclePose(me.weapon, this.cycling === me.weapon ? me.delay : 0)
    if (cycle.slide > 0 && !this.lastSlide) tone(me.weapon === 2 ? 680 : 220, 0.079, 0.14, 'triangle')
    if (!cycle.slide && this.lastSlide && this.cycling >= 0)
      tone(me.weapon === 2 ? 415 : 142, 0.096, 0.16, 'square')
    this.lastSlide = cycle.slide
    this.hands[0].position.set(
      -0.061 - cycle.roll * 0.23,
      -0.113 + cycle.roll * 0.297,
      -0.18 + (me.weapon === 3 ? cycle.slide * 0.55 : cycle.roll * 0.61 + cycle.slide * 0.69),
    )
    const focus = T.MathUtils.smoothstep(this.focus, 0, 1) * (1 - cycle.tilt)
    this.walkFov = T.MathUtils.damp(this.walkFov, run ? 85 : hipFov, 15, dt)
    cam.fov = T.MathUtils.lerp(this.walkFov, aimFov(me.weapon), focus)
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
    const reload = me.reload ? Math.sin((Math.PI * me.reload) / gear[me.weapon].reload) : 0
    poseWeapon(this.arms, model, focus, step, this.recoil, reload, cycle)
    this.scope.hidden = !this.arms.visible || !model.scoped || focus < 1
    this.flash.scale.setScalar(me.weapon === 3 ? 0.073 : 0.121)
    this.flash.visible = this.recoil > 0.57 && me.weapon < 8
    this.flash.position.set(0, 0.014 - focus * 0.14, -0.41)
    this.recoil *= Math.exp(-dt * 18)
    this.shake *= Math.exp(-dt * 8)
    this.hurt = Math.max(0, this.hurt - dt * 2)
    this.mark = Math.max(0, this.mark - dt * 5)
    $('#hurt').style.opacity = String(this.hurt)
    $('#hit').style.opacity = String(this.mark)
    for (const a of this.pool) {
      a.obj.visible = a.life > 0
      if (a.life > 0) {
        a.life -= dt
        a.v.y -= dt * a.gravity
        a.obj.position.addScaledVector(a.v, dt)
        if (a.gravity) a.obj.rotation.z += dt * 17
      }
    }
    this.puddles = this.puddles.filter((p) => {
      if (t < p.until) return true
      this.scene.remove(p.obj)
      return false
    })
    const shadowKey =
      [...players.values()]
        .filter((p) => p.id !== me.id || p.ride)
        .map((p) => [
          p.id,
          Math.round(p.x * 10),
          Math.round(p.y * 10),
          Math.round(p.z * 10),
          p.stance,
          Math.round(p.yaw * 5),
          p.hp > 0,
          p.ride,
          p.flags & K.Emote,
        ])
        .join() +
      [...this.court.breakable.values()].map((o) => +o.visible).join() +
      [...this.items.values()].map((o) => [o.data.air, o.data.owner, o.data.x, o.data.z]).join()
    this.court.update(dt, chaos === 5, shadowKey, cam)
    renderer.render(this.scene, cam)
  }
  victory?: { scene: T.Scene; cast: Body[]; camera: T.PerspectiveCamera }
  lineup(ids: number[], members: Member[], players?: Map<number, Player>) {
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(36, 1, 0.1, 60)
    const cast = ids.slice(0, 5).map((id, i) => {
      const m = members.find((x) => x.id === id)
      const model = mascot(m?.skin, players?.get(id)?.weapon, players?.get(id)?.team, paints[m?.paint ?? 0])
      const step = ids.length > 3 ? 0.98 : 1.45
      model.root.position.set((i - (Math.min(5, ids.length) - 1) / 2) * step, -1.2, -Math.abs(i - 2) * 0.39)
      scene.add(model.root)
      return model
    })
    const sun = new T.DirectionalLight(0xfff5de, 2.2)
    sun.position.set(3, 4, 3)
    scene.add(new T.HemisphereLight(0xe1f3ff, 0xc1e3ff, 2.1), sun)
    scene.background = new T.Color(0x1d528f)
    this.victory = { scene, camera, cast }
  }
  celebrate(t: number) {
    if (!this.victory) return
    const { camera, cast, scene } = this.victory
    camera.aspect = innerWidth / innerHeight
    camera.position.set(0, 0, Math.max(6.3, 11 / camera.aspect))
    camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.205, 0, innerWidth, innerHeight)
    camera.updateProjectionMatrix()
    cast.forEach((m, i) => m.animate(t * 0.001 + i, 0, 0.65))
    renderer.render(scene, camera)
  }
  dispose() {
    this.scope.hidden = true
    this.streaks.hidden = true
    for (const entry of this.cars.values()) entry.obj.geometry.dispose()
    this.cars.clear()
    this.victory?.scene.clear()
    this.rigs.dispose()
    this.goalResource?.dispose()
    this.flash.material.dispose()
    this.court.dispose()
    this.scene.clear()
    renderer.renderLists.dispose()
  }
}
import { mat as matFor } from './models.ts'
