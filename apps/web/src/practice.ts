import { Room, type Seat } from '../../game-server/src/room.ts'
import { defaults, maps } from '../../../packages/game-config/index.ts'
import { unpack } from '../../../packages/protocol/index.ts'

// Private simulation only. No account, matchmaking, network connection or settlement.
export class Practice {
  readyState = 1
  bufferedAmount = 0
  binaryType: BinaryType = 'arraybuffer'
  onopen: (() => void) | null = null
  onclose: ((e: CloseEvent) => void) | null = null
  onmessage: ((e: MessageEvent) => void) | null = null
  private room?: Room
  private seat?: Seat
  constructor() {
    queueMicrotask(() => this.onopen?.())
  }
  private deliver(data: string | Uint8Array) {
    const payload = typeof data === 'string' ? data : data.slice().buffer
    queueMicrotask(() => {
      if (this.readyState === 1) this.onmessage?.(new MessageEvent('message', { data: payload }))
    })
  }
  send(data: string | Uint8Array) {
    if (this.readyState !== 1) return
    if (typeof data === 'string') {
      const m = JSON.parse(data)
      if (m.type === 'join' && m.action === 'practice' && !this.room) {
        this.room = new Room('', {
          ...defaults,
          private: true,
          practice: true,
          map: Number.isInteger(m.map) && maps[m.map] ? m.map : 0,
          weather: m.weather,
        })
        const sink = { readyState: 1, bufferedAmount: 0, send: this.deliver.bind(this), close: () => {} }
        this.seat = this.room.join(sink, m.name, m.skin, m.weapon)
      }
      return
    }
    const input = unpack(data)
    if (input && this.room && this.seat && this.room.accept(this.seat, input))
      this.room.step(performance.now())
  }
  localPose() {
    const p = this.seat && this.room?.players.get(this.seat.id)
    return p && { ...p }
  }
  close() {
    this.readyState = 3
    this.room?.free()
    this.room = undefined
    this.seat = undefined
    this.onopen = this.onmessage = this.onclose = null
  }
}
