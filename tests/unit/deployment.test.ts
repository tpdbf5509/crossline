import test from 'node:test'
import assert from 'node:assert/strict'
import { deployment, checkProvider } from '../../apps/web/src/deployment.ts'
const web = 'https://play.example.com'
const auth = 'https://crossline-fixture.supabase.co'
const game = 'https://game.example.com'
test('cloud clients require canonical independent HTTPS hosts or explicitly unconfigured practice', () => {
  assert.deepEqual(deployment({ auth, game }, web), { auth, game })
  assert.equal(deployment({ auth: null, game: null }, web), null)
  for (const url of [
    web,
    auth,
    null,
    'http://game.example.com',
    'https://localhost',
    'https://127.0.0.1:4000',
    game + '/',
    game + '?bad',
    game + '#room',
    'https://*.example.com',
    'https://user@game.example.com',
    'https://x.example.com:22',
    'https://a.example.com\n',
  ]) {
    assert.throws(() => deployment({ auth, game: url }, web))
  }
  assert.throws(() => deployment({ game, auth: auth + '.example.com' }, web))
  assert.throws(() => deployment({}, web))
})
test('cloud clients reject absent or switched Supabase configuration and private key types', () => {
  checkProvider(auth, auth, 'sb_publishable_fixture')
  assert.throws(() => checkProvider(auth, undefined, undefined))
  assert.throws(() => checkProvider(auth, 'https://second.supabase.co', 'sb_publishable_fixture'))
  assert.throws(() => checkProvider(auth, auth, 'private'))
})
