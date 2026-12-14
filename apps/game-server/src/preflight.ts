import { importJWK } from 'jose'
import { authConfig } from './auth.ts'
import { serverConfig } from './config.ts'
import { Services, type Query } from './persistence.ts'

// Read-only operator check, never used by the simulation or a public endpoint.
export async function verifyDatabase(db: Query) {
  const { rows } = await db.query(`
    with required(name) as (values
      ('profiles'),('wallets'),('matches'),('match_players'),('match_settlements'),
      ('currency_ledger'),('inventory'),('catalog_items'),('equipped_items'),
      ('reward_boxes'),('shop_rotations'),('user_achievements'),('friendships'),
      ('reports'),('bug_reports'))
    select bool_and(coalesce(
        c.relrowsecurity and has_table_privilege(c.oid,'SELECT')
        and (r.name='catalog_items' or has_table_privilege(c.oid,'INSERT'))
        and (r.name not in ('profiles','wallets','equipped_items','friendships','reward_boxes','user_achievements')
             or has_table_privilege(c.oid,'UPDATE'))
        and (r.name<>'friendships' or has_table_privilege(c.oid,'DELETE'))
        and not has_any_column_privilege('authenticated',c.oid,'UPDATE')
        and not has_any_column_privilege('anon',c.oid,'UPDATE')
        and not has_any_column_privilege('authenticated',c.oid,'INSERT')
        and not has_any_column_privilege('anon',c.oid,'INSERT')
        and not has_table_privilege('authenticated',c.oid,'DELETE')
        and not has_table_privilege('anon',c.oid,'DELETE'), false)) as protected
    from required r left join pg_class c on c.relname=r.name and c.relnamespace='arena'::regnamespace`)
  if (rows[0]?.protected !== true) throw Error('schema')
  const check = await db.query(`
    select arena.session_active(null::uuid,null::uuid) = false
      and bool_and(has_function_privilege(name,'EXECUTE')
        and not has_function_privilege('authenticated',name,'EXECUTE')
        and not has_function_privilege('anon',name,'EXECUTE')) as ok
    from (values ('arena.settle(uuid)'),('arena.rotate_shop()'),('arena.purchase(uuid,text,uuid)'),
                 ('arena.open_box(uuid,uuid)'),('arena.session_active(uuid,uuid)')) f(name)`)
  if (check.rows[0]?.ok !== true) throw Error('permissions')
}

export async function verifyIssuer(url: string) {
  const res = await fetch(url + '/auth/v1/.well-known/jwks.json', {
    redirect: 'error',
    signal: AbortSignal.timeout(4500),
  })
  if (!res.ok) throw Error('jwks')
  const { keys } = await res.json()
  if (Array.isArray(keys))
    for (const k of keys) {
      if (!k || k.d || (k.use && k.use !== 'sig')) continue
      const alg = k.kty === 'RSA' ? 'RS256' : k.kty === 'EC' && k.crv === 'P-256' ? 'ES256' : null
      if (!alg || (k.alg && k.alg !== alg)) continue
      const key = await importJWK(k, alg)
      if ('type' in key && key.type === 'public') return
    }
  throw Error('jwks')
}

export async function preflight() {
  let stage = 'environment'
  try {
    const env = serverConfig(process.env)
    const config = authConfig()
    if (!env.production || !config || env.serveWeb || !env.tlsProxy) throw Error()
    stage = 'issuer'
    await verifyIssuer(config.url)
    stage = 'database'
    const services = new Services(config)
    try {
      await verifyDatabase(services.db)
    } finally {
      await services.close()
    }
    console.log(JSON.stringify({ event: 'preflight', ok: true }))
  } catch {
    console.error(JSON.stringify({ event: 'preflight', ok: false, stage }))
    process.exitCode = 1
  }
}
