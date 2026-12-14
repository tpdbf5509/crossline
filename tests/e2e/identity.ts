// Standalone test processes only. Neither a production switch nor a Supabase deployment.
// Exercise the actual JWT verifier, schema and service queries. Replace just JWKS HTTP
// and the PostgreSQL transport. One embedded connection, one result transaction at a time.
import { PGlite } from '@electric-sql/pglite'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { generateKeyPair, exportJWK, SignJWT } from 'jose'
import { Pool } from 'pg'
import { mock } from 'node:test'
import assert from 'node:assert/strict'

export async function localIdentity() {
  const db = new PGlite()
  const url = 'https://crossline-fixture.supabase.co'
  const issuer = url + '/auth/v1'
  const { publicKey, privateKey } = await generateKeyPair('ES256')
  const key = await exportJWK(publicKey)
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    create table auth.sessions(id uuid primary key,user_id uuid not null,not_after timestamptz);
    grant usage on schema auth to service_role;
    grant select(id,user_id,not_after) on auth.sessions to service_role;
    create function auth.uid() returns uuid language sql stable as $$select null::uuid$$;
  `)
  await db.exec(await readFile('supabase/schema.sql', 'utf8'))
  const users = Array.from({ length: 21 }, () => ({ uid: randomUUID(), sid: randomUUID() }))
  users[20].uid = users[0].uid
  for (const { uid, sid } of users) {
    await db.query('insert into auth.users values ($1) on conflict do nothing', [uid])
    await db.query('insert into auth.sessions values ($1,$2,null)', [sid, uid])
  }
  await db.exec('set role service_role')
  Object.assign(process.env, {
    AUTH_ENABLED: '1',
    SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_' + randomUUID(),
    DATABASE_URL: ['postgresql:', '//127.0.0.1:1/fixture'].join(''),
  })
  mock.method(globalThis, 'fetch', async (input: URL | string) => {
    assert(String(input) === issuer + '/.well-known/jwks.json')
    return Response.json({ keys: [key] })
  })
  const query = (sql: string, params?: unknown[]) => db.query(sql, params)
  // Serialize checkout so simultaneous results cannot share a transaction.
  let available = Promise.resolve()
  async function checkout() {
    const prior = available
    let release!: () => void
    available = new Promise<void>((resolve) => {
      release = resolve
    })
    await prior
    return { query, release }
  }
  mock.method(Pool.prototype, 'query', async (sql: string, params?: unknown[]) => {
    const client = await checkout()
    try {
      return await client.query(sql, params)
    } finally {
      client.release()
    }
  })
  mock.method(Pool.prototype, 'connect', checkout)
  async function sign(i: number, remaining = 600) {
    const { uid, sid } = users[i]
    const now = Math.floor(Date.now() / 1000)
    return new SignJWT({
      sub: uid,
      session_id: sid,
      role: 'authenticated',
      aud: 'authenticated',
      iss: issuer,
    })
      .setProtectedHeader({ alg: 'ES256' })
      .setIssuedAt(now - 240)
      .setExpirationTime(now + remaining)
      .sign(privateKey)
  }
  return {
    url,
    db,
    sign,
    users,
    async close() {
      mock.restoreAll()
      await db.close()
    },
  }
}
