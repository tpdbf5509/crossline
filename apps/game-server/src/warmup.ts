import { HZ, Key as K, ROOM_CAP, SNAP_EVERY, fleet, idle } from '../../../packages/game-config/index.ts'
import { rows, snapshot, type Baseline } from '../../../packages/protocol/index.ts'
import { Arena, ready, spawn } from '../../../packages/simulation/index.ts'

// Exercise WASM world creation, scene queries and the snapshot codec before
// starting the tick clock. Never create a match, client, account or reward.
export async function warmup() {
  await ready
  const arena = new Arena()
  try {
    arena.parking(fleet(false, 'tdm'))
    const players = Array.from({ length: ROOM_CAP }, (_, n) => {
      const player = spawn(n + 1, n % 2)
      player.x = (Math.floor(n / 2) - 2) * 3
      return player
    })
    let previous: [number, Baseline] | undefined
    for (let tick = 1; tick <= HZ * 2; tick++) {
      const keys = K.W | (tick <= HZ ? K.D : K.A) | (tick === HZ ? K.Jump : 0)
      for (const p of players) arena.move(p, { ...idle(), yaw: p.yaw, keys }, players)
      if (tick % SNAP_EVERY !== 0) continue
      const current = rows(players)
      snapshot({ tick, time: 0, red: 0, blue: 0, phase: 0, chaos: 0 }, tick, current, previous)
      previous = [tick, current]
    }
  } finally {
    arena.free()
  }
}
