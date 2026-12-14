import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { generateKeyPair, exportJWK, SignJWT, createLocalJWKSet } from 'jose'
import { Identity } from '../../apps/game-server/src/auth.ts'
test('JWT validates asymmetric signature, issuer, subject, session, expiry, role and audience', async () => {
  const { publicKey, privateKey } = await generateKeyPair('ES256')
  const auth = new Identity('https://test.invalid', createLocalJWKSet({ keys: [await exportJWK(publicKey)] }))
  const uid = randomUUID(),
    claims = {
      sub: uid,
      role: 'authenticated',
      session_id: randomUUID(),
      exp: Math.floor(Date.now() / 1000) + 60,
      iss: auth.issuer,
      aud: 'authenticated',
    }
  const sign = (extra: object = {}, key = privateKey) =>
    new SignJWT({ ...claims, ...extra }).setProtectedHeader({ alg: 'ES256' }).setIssuedAt().sign(key)
  assert.equal((await auth.verify(await sign())).uid, uid)
  for (const change of [
    { exp: 1 },
    { exp: claims.exp + 0.5 },
    { iss: 'bad' },
    { role: 'service_role' },
    { sub: '' },
    { session_id: null },
    { aud: 'other' },
  ])
    await assert.rejects(auth.verify(await sign(change)))
  await assert.rejects(auth.verify(await sign({}, (await generateKeyPair('ES256')).privateKey)))
  await assert.rejects(auth.verify('invalid'))
})
