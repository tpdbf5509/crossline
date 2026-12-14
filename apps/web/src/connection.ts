// A timer task may run before queued WebSocket message tasks after a stalled
// main thread. Allow one bounded dispatch window, only after a local stall.
// Neither repeated stalls nor outbound traffic can extend a pending check.
export class ReceiveWatch {
  private receivedAt = 0
  private checkedAt = 0
  private deadline = 0

  received(now: number) {
    this.receivedAt = this.checkedAt = now
    this.deadline = 0
  }

  check(now: number) {
    const gap = now - this.checkedAt
    this.checkedAt = now
    if (now - this.receivedAt <= 12_000) return 'live'
    if (this.deadline) return now < this.deadline ? 'wait' : 'expired'
    if (gap < 1_000) return 'expired'
    this.deadline = now + 1_500
    return 'probe'
  }
}
