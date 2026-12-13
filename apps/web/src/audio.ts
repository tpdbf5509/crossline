import { prefs } from './ui.ts'
import type { XYZ } from '../../../packages/simulation/index.ts'
let ctx: AudioContext | undefined,
  count = 0
export function unlock() {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
}
export function listener(p: XYZ, yaw: number, pitch: number) {
  if (!ctx) return
  const a = ctx.listener
  a.positionX.value = p.x
  a.positionY.value = p.y
  a.positionZ.value = p.z
  a.forwardX.value = -Math.sin(yaw) * Math.cos(pitch)
  a.forwardZ.value = -Math.cos(yaw) * Math.cos(pitch)
  a.forwardY.value = Math.sin(pitch)
}
export function tone(
  freq: number,
  duration = 0.08,
  vol = 0.11,
  shape: OscillatorType = 'sine',
  source: number | XYZ = 0,
  music = false,
  delay = 0,
) {
  if (
    !ctx ||
    !prefs.sound ||
    !prefs.volume ||
    count >= 24 ||
    (music && !prefs.music) ||
    (!music && !prefs.effects)
  )
    return
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime + delay
  osc.type = shape
  osc.frequency.setValueAtTime(freq, t)
  if (!music) osc.frequency.exponentialRampToValueAtTime(freq * 0.39, t + duration)
  const target = Math.max(0.00011, (vol * prefs.volume * (music ? prefs.music : prefs.effects)) / 10000)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(target, t + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  const node =
    typeof source === 'number'
      ? new StereoPannerNode(ctx, { pan: Math.max(-1, Math.min(1, source)) })
      : new PannerNode(ctx, {
          panningModel: 'HRTF',
          positionX: source.x,
          positionY: source.y,
          positionZ: source.z,
          refDistance: 3,
          maxDistance: 85,
          rolloffFactor: 1.12,
        })
  osc.connect(gain).connect(node).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + duration)
  count++
  osc.onended = () => {
    osc.disconnect()
    gain.disconnect()
    node.disconnect()
    count--
  }
}
export function shoot(w: number, source: number | XYZ = 0) {
  tone(
    [275, 370, 139, 110, 346, 215, 85, 840, 1250, 147][w],
    w === 6 ? 0.53 : 0.19,
    0.25,
    w > 6 ? 'sine' : 'sawtooth',
    source,
  )
  tone(w === 8 ? 1830 : 93, w === 8 ? 0.52 : 0.17, 0.32, 'triangle', source)
}
let beat = 0,
  due = 0
export function music(t: number, mode: 'lobby' | 'match' | 'final') {
  if (t < due || !ctx || ctx.state !== 'running') return
  const battle = mode !== 'lobby'
  const delta = mode === 'final' ? 176 : battle ? 238 : 294
  due = t + delta
  beat = (beat + 1) % 32
  const base = (battle ? [98, 98, 87.31, 73.42] : [130.81, 164.81, 146.83, 98])[Math.floor(beat / 8)]
  if (beat % 2 === 0) tone(base, 0.34, battle ? 0.057 : 0.102, 'triangle', 0, true)
  if (beat % 4 === 0) tone(67, 0.109, 0.132, 'sine', 0, true)
  if (!battle && beat % 4 !== 2)
    tone(base * [2, 3, 2, 4, 3, 2.5, 2, 3][beat % 8], 0.31, 0.076, 'sine', 0, true)
  if (mode === 'final') tone(beat % 4 ? 294 : 392, 0.139, 0.07, 'triangle', 0, true)
}
export function fanfare(won: boolean) {
  ;(won ? [392, 494, 587, 784] : [392, 329, 293, 196]).forEach((f, i) =>
    tone(f, i === 3 ? 1 : 0.43, 0.38, 'triangle', 0, true, 0.164 * i),
  )
}
