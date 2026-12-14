import test from 'node:test'
import assert from 'node:assert/strict'
import { ReceiveWatch } from '../../apps/web/src/connection.ts'

test('regular sampling times out at twelve seconds without extending a dead connection', () => {
  const watch = new ReceiveWatch()
  watch.received(50)
  for (let t = 50; t <= 12050; t += 15) assert.equal(watch.check(t), 'live')
  assert.equal(watch.check(12051), 'expired')
})

test('one dispatch window recovers queued messages and resets for the next stall', () => {
  const watch = new ReceiveWatch()
  watch.received(100)
  assert.equal(watch.check(12600), 'probe')
  assert.equal(watch.check(12615), 'wait')
  watch.received(12625)
  assert.equal(watch.check(12630), 'live')
  assert.equal(watch.check(30000), 'probe')
  assert.equal(watch.check(31499), 'wait')
  assert.equal(watch.check(31500), 'expired')
  watch.received(50000)
  assert.equal(watch.check(50001), 'live')
})

test('stalls cannot repeatedly extend a silent socket deadline', () => {
  const watch = new ReceiveWatch()
  watch.received(0)
  assert.equal(watch.check(13000), 'probe')
  assert.equal(watch.check(31000), 'expired')
})
