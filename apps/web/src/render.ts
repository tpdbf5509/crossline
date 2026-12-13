import * as T from 'three'
import { mascot, blaster, cleanup } from './models.ts'
import { $, prefs } from './ui.ts'
export const canvas = $<HTMLCanvasElement>('#world')
export const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
})
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.enabled = true
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(32, 1, 0.05, 100)
const key = new T.DirectionalLight(0xfff0d8, 2.38)
key.position.set(3.6, 6, 4)
key.castShadow = true
key.shadow.mapSize.set(1024, 1024)
Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 0.1, far: 17 })
key.shadow.normalBias = 0.008
key.shadow.bias = -0.0004
const rim = new T.DirectionalLight(0xfff6d7, 3.8)
rim.position.set(2, 4, -3)
const fill = new T.DirectionalLight(0xc0e6ff, 0.92)
fill.position.set(-5, 1, 2)
scene.add(new T.HemisphereLight(0xe1efff, 0xb4ccff, 1.64), key, rim, fill)
const floor = new T.Mesh(
  new T.PlaneGeometry(20, 20),
  new T.ShadowMaterial({ color: 0x001438, opacity: 0.49 }),
)
floor.rotation.x = -Math.PI / 2
floor.receiveShadow = true
scene.add(floor)
const shadow = document.createElement('canvas')
shadow.width = shadow.height = 128
const ctx = shadow.getContext('2d')!,
  g = ctx.createRadialGradient(64, 64, 12, 64, 64, 64)
g.addColorStop(0, '#031733cc')
g.addColorStop(1, '#061a3700')
ctx.fillStyle = g
ctx.fillRect(0, 0, 128, 128)
const blob = new T.Mesh(
  new T.PlaneGeometry(2.2, 1.37),
  new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadow), transparent: true, depthWrite: false }),
)
blob.rotation.x = -Math.PI / 2
blob.position.y = 0.002
scene.add(blob)
let hero = mascot(prefs.skin, prefs.weapon),
  preview = blaster(prefs.weapon),
  angle = -0.22,
  waveUntil = 0,
  drag = 0
scene.add(hero.root, preview)
let paint: number | undefined
export function setPaint(c: number | undefined) {
  paint = c
  showHero()
}
export let locker = false
const teammates: ReturnType<typeof mascot>[] = []
export function partyModels(skins: number[]) {
  for (const model of teammates) scene.remove(model.root)
  teammates.length = 0
  for (const [i, skin] of skins.entries()) {
    const mate = mascot(skin, 1)
    mate.root.position.set(
      (i % 2 ? 1 : -1) * (1.26 + Math.floor(i / 2) * 0.96),
      0.19,
      -1.44 - Math.floor(i / 2) * 0.78,
    )
    mate.root.rotation.y = i % 2 ? -0.48 : 0.34
    mate.root.scale.setScalar(0.83)
    scene.add(mate.root)
    teammates.push(mate)
  }
}
export function showHero() {
  scene.remove(hero.root)
  hero = mascot(prefs.skin, prefs.weapon, undefined, paint)
  scene.add(hero.root)
}
export function showWeapon(i: number) {
  scene.remove(preview)
  preview = blaster(i, paint)
  scene.add(preview)
}
export function animateHero() {
  waveUntil = performance.now() + 1750
}
export function switchTab(isLocker: boolean) {
  locker = isLocker
  angle = locker ? 0.3 : -0.22
  $('#locker').hidden = !locker
  for (const id of ['#playlist', '#hero-controls', '#emote']) $(id).hidden = locker
  $('#loadout').classList.toggle('active', locker)
  $('#play').classList.toggle('active', !locker)
}
canvas.onpointerdown = (e) => {
  if (!$('#lobby').hidden) {
    drag = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
}
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId) && !$('#lobby').hidden) {
    angle += (e.clientX - drag) * 0.013
    drag = e.clientX
  }
}
export function lobby(t: number) {
  camera.aspect = innerWidth / innerHeight
  camera.position.set(0, 1.56, 6.68)
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    innerWidth * (camera.aspect < 1.34 ? -0.18 : -0.14),
    innerHeight * 0.048,
    innerWidth,
    innerHeight,
  )
  camera.updateProjectionMatrix()
  const w = Math.sin((Math.max(0, waveUntil - t * 1000) / 1750) * Math.PI)
  hero.root.visible = floor.visible = blob.visible = !locker
  hero.root.rotation.y = angle + w * Math.PI * 0.22
  hero.root.position.y = 0.19 + w * 0.14
  floor.position.y = 0.19
  blob.position.y = 0.192
  hero.animate(t, 0, w)
  teammates.forEach((m, i) => {
    m.root.visible = !locker
    m.animate(t + i * 0.52)
  })
  preview.visible = locker
  preview.position.y = 1.58 + Math.sin(t * 2) * 0.04
  preview.rotation.set(0.13, angle + Math.sin(t) * 0.22, -0.17)
  preview.scale.setScalar(Math.min(2.35, camera.aspect * 1.36))
  renderer.render(scene, camera)
}
export function resize(scale = 1) {
  const ratio = (Math.min(2, devicePixelRatio) * scale * prefs.scale) / 100
  if (Math.abs(renderer.getPixelRatio() - ratio) > 0.001) renderer.setPixelRatio(ratio)
  if (Math.abs(canvas.width - innerWidth * ratio) >= 1 || Math.abs(canvas.height - innerHeight * ratio) >= 1)
    renderer.setSize(innerWidth, innerHeight, false)
  renderer.shadowMap.enabled = prefs.shadow
}
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) {
    cleanup()
    floor.geometry.dispose()
    floor.material.dispose()
    blob.geometry.dispose()
    blob.material.map?.dispose()
    blob.material.dispose()
    renderer.dispose()
  }
})
