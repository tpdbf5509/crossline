// Optional instrumentation in the isolated benchmark child only. No client data.
import { PerformanceObserver } from 'node:perf_hooks'
import { HZ, SNAP_EVERY } from '../../packages/game-config/index.ts'
import { WebSocket } from 'ws'
import { Arena } from '../../packages/simulation/index.ts'
import { Goals } from '../../apps/game-server/src/objectives.ts'
import { Room } from '../../apps/game-server/src/room.ts'
import { metrics } from '../../apps/game-server/src/server.ts'

type Sample = {
  start: number
  number: number
  wallMs: number
  cpuMs: number
  roomMs: number[]
  snapshot: boolean
  playerMs: number
  moveMs: number
  fireMs: number
  historyAndSnapshotMs: number
  binarySendMs: number
}
const budget = 1000 / HZ
export function profileTicks() {
  const intervals: { at: number; duration: number }[] = []
  const gc = new PerformanceObserver((list) => {
    for (const e of list.getEntries()) intervals.push({ at: e.startTime, duration: e.duration })
    if (intervals.length > 20000) intervals.splice(0, intervals.length - 20000)
  })
  gc.observe({ entryTypes: ['gc'] })
  const step = Room.prototype.step
  const slowest: Sample[] = []
  const firing: number[] = []
  const costs = [[], []] as number[][]
  let sample: Sample | undefined,
    number = 0,
    over = 0
  function save() {
    if (!sample) return
    const s = sample
    const group = costs[Number(s.snapshot)]
    if (group.length < 120000) group.push(s.wallMs)
    if (s.fireMs && firing.length < 120000) firing.push(s.fireMs)
    if (s.wallMs > budget) over++
    if (slowest.length < 12 || s.wallMs > slowest[11].wallMs) {
      slowest.push(s)
      slowest.sort((a, b) => b.wallMs - a.wallMs)
      slowest.length = Math.min(12, slowest.length)
    }
  }
  // moveMs and fireMs are subsets of playerMs. Binary send time belongs to the
  // history/snapshot stage and excludes asynchronous socket flushing.
  const update = Room.prototype.update,
    fire = Room.prototype.fire,
    move = Arena.prototype.move
  const advance = Goals.prototype.advance,
    send = WebSocket.prototype.send
  let active: Sample | undefined,
    historyStart = 0
  Room.prototype.update = function (p, seat) {
    const at = performance.now()
    update.call(this, p, seat)
    if (active) active.playerMs += performance.now() - at
  }
  Room.prototype.fire = function (p, seat) {
    const at = performance.now()
    fire.call(this, p, seat)
    if (active) active.fireMs += performance.now() - at
  }
  Arena.prototype.move = function (p, i, others) {
    const at = performance.now()
    move.call(this, p, i, others)
    if (active) active.moveMs += performance.now() - at
  }
  Goals.prototype.advance = function (room) {
    advance.call(this, room)
    historyStart = performance.now()
  }
  WebSocket.prototype.send = new Proxy(send, {
    apply(target, socket, args) {
      if (!active || typeof args[0] === 'string') return Reflect.apply(target, socket, args)
      const at = performance.now()
      const result = Reflect.apply(target, socket, args)
      active.binarySendMs += performance.now() - at
      return result
    },
  })
  Room.prototype.step = function (now) {
    if (!sample || sample.start !== now) {
      save()
      sample = {
        start: now,
        number: ++number,
        wallMs: 0,
        cpuMs: 0,
        roomMs: [],
        snapshot: false,
        playerMs: 0,
        moveMs: 0,
        fireMs: 0,
        historyAndSnapshotMs: 0,
        binarySendMs: 0,
      }
    }
    const start = performance.now()
    const cpu = process.threadCpuUsage()
    historyStart = 0
    active = sample
    const result = step.call(this, now)
    active = undefined
    if (historyStart) sample.historyAndSnapshotMs += performance.now() - historyStart
    const run = process.threadCpuUsage(cpu)
    const end = performance.now()
    sample.cpuMs += (run.user + run.system) / 1000
    sample.wallMs = end - now
    sample.roomMs.push(end - start)
    sample.snapshot ||= this.state.tick % SNAP_EVERY === 0
    return result
  }
  return () => {
    WebSocket.prototype.send = send
    Arena.prototype.move = move
    Goals.prototype.advance = advance
    Room.prototype.fire = fire
    Room.prototype.update = update
    Room.prototype.step = step
    save()
    for (const e of gc.takeRecords()) intervals.push({ at: e.startTime, duration: e.duration })
    gc.disconnect()
    return {
      ticks: number,
      over,
      withSnapshot: metrics(costs[1]),
      withoutSnapshot: metrics(costs[0]),
      firePerActiveTick: metrics(firing),
      gc: metrics(intervals.map((e) => e.duration)),
      slowest: slowest.map(({ start, ...s }) => ({
        ...s,
        gcOverlapMs: intervals.reduce(
          (sum, e) =>
            sum + Math.max(0, Math.min(start + s.wallMs, e.at + e.duration) - Math.max(start, e.at)),
          0,
        ),
      })),
    }
  }
}
