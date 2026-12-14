import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

// Isolate the JWKS/pg transports and generated auth configuration from other suites.
test(
  'signed 2v2 sessions, renewal, expiry, reconnect and private match history',
  { timeout: 45000 },
  async () => {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['--import', 'tsx', 'tests/e2e/authenticated.ts'],
      {
        timeout: 40000,
        env: { PATH: process.env.PATH },
      },
    )
    assert.match(stdout, /PASS loopback/)
  },
)
