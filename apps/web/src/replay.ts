import type { Frame } from '../../../packages/protocol/index.ts'
import type { XYZ } from '../../../packages/simulation/index.ts'

export type Fire = {
  tick: number
  eventId: number
  from: number
  o: XYZ
  end: XYZ
  weapon: number
  wall: number
}
export type Clip = { score: number; frames: Frame[]; focus: number; events: Fire[]; caption: string }
export class Highlights {
  recent: Fire[] = []
  best?: Clip
  funny?: Clip
  playing?: { clip: Clip; at: number; next: number; done: () => void }
  shot(event: Fire) {
    this.recent.push(event)
    if (this.recent.length > 240) this.recent.shift()
  }
  record(
    frames: Frame[],
    event: { tick: number; from: number; to: number; kind: string; weapon: number; streak: number },
  ) {
    const last = frames.slice(-98)
    if (!last.length) return
    const events = this.recent.filter((e) => e.tick >= last[0].tick && e.tick <= event.tick)
    const score = event.streak * 100 + (last.at(-1)?.players.get(event.from)?.assists ?? 0)
    const fun =
      ['sneak', 'boom', 'vehicle', 'prop', 'foam'].indexOf(event.kind) + 1 + (event.weapon >= 7 ? 3 : 0)
    if (event.to !== event.from && score > (this.best?.score ?? 0))
      this.best = { score, frames: last, focus: event.from, events, caption: '최고의 플레이' }
    if (fun > (this.funny?.score ?? 0))
      this.funny = { score: fun, frames: last, focus: event.to, events, caption: '코믹 하이라이트' }
  }
  play(clip: Clip, done: () => void) {
    this.playing = { clip, at: performance.now(), next: 0, done }
  }
  sample(now: number, fire: (event: Fire) => void) {
    const p = this.playing
    if (!p) return
    const tick = p.clip.frames[0].tick + (now - p.at) * 0.0576
    const f = p.clip.frames.findLast((f) => f.tick <= tick)
    while (p.next < p.clip.events.length && p.clip.events[p.next].tick <= tick) fire(p.clip.events[p.next++])
    if (tick > p.clip.frames.at(-1)!.tick + 23) {
      this.playing = undefined
      p.done()
      return
    }
    if (f) return { frame: f, focus: p.clip.focus, caption: p.clip.caption }
  }
}
