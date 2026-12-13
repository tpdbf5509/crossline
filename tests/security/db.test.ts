import { PGlite } from '@electric-sql/pglite'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import test from 'node:test'
test('isolated Postgres: own row, no direct writes, 10 attempts settle once, purchase and rollback', async () => {
  const db = new PGlite(),
    a = randomUUID(),
    b = randomUUID(),
    m = randomUUID()
  try {
    await db.exec(`
   create role anon;
   create role authenticated;
   create role service_role bypassrls;
   create schema auth;
   create table auth.sessions(id uuid primary key,user_id uuid not null,not_after timestamptz);
   grant usage on schema auth to service_role;grant select on auth.sessions to service_role;
   create table auth.users(id uuid primary key);
   grant usage on schema auth to authenticated;
   create function auth.uid() returns uuid language sql stable as $$ select current_setting('test.subject')::uuid $$;
  `)
    await db.exec(await readFile('supabase/schema.sql', 'utf8'))
    await db.query('insert into auth.users values ($1),($2)', [a, b])
    await db.exec(`set role service_role;
    insert into arena.profiles(user_id,display_name) values ('${a}','a'),('${b}','b');
    insert into arena.wallets(user_id) values ('${a}'),('${b}');
    insert into arena.matches values ('${m}','tdm','sky',1,now(),now(),'{}');
    insert into arena.match_players values ('${m}','${a}',0,1,0,0,60,0,true),('${m}','${b}',1,0,1,0,60,0,false);
    insert into arena.catalog_items values ('a','skin','basic','x',true),('b','card','rare','y',true);
    insert into arena.shop_rotations values ((now() at time zone 'Asia/Seoul')::date,1,'a','coins',30),((now() at time zone 'Asia/Seoul')::date,2,'b','coins',200);
  `)
    const scalar = async (sql: string, args: unknown[] = []) =>
      Object.values((await db.query<Record<string, unknown>>(sql, args)).rows[0])[0]
    for (let i = 0; i < 10; i++) assert.equal(await scalar('select arena.settle($1)', [m]), !i)
    assert.equal(await scalar('select count(*)::int from arena.currency_ledger'), 3)
    const req = randomUUID()
    assert.equal(await scalar("select arena.purchase($1,'a',$2)", [a, req]), true)
    assert.equal(await scalar("select arena.purchase($1,'a',$2)", [a, req]), false)
    await assert.rejects(db.query("select arena.purchase($1,'b',$2)", [a, randomUUID()]), /check constraint/)
    await db.exec(`reset role;set role authenticated;set test.subject='${a}'`)
    assert.deepEqual((await db.query('select user_id,coins::int from arena.wallets')).rows, [
      { user_id: a, coins: 45 },
    ])
    assert.equal(await scalar('select count(*)::int from arena.inventory'), 1)
    assert.equal(await scalar('select count(*)::int from arena.currency_ledger'), 3)
    assert.equal(await scalar('select xp::int from arena.profiles'), 100)
    for (const q of [
      'update arena.wallets set coins=99',
      'select * from arena.moderation_actions',
      'select arena.settle(null)',
      'insert into arena.inventory default values',
      'update arena.ratings set mmr=9',
    ]) {
      await assert.rejects(db.query(q), /permission denied/)
    }
    assert.equal(await scalar('select tokens::int from arena.wallets'), 5)
    await db.exec('reset role;set role service_role')
    const bid = await scalar('select box_id from arena.reward_boxes')
    await assert.rejects(db.query('select arena.open_box($1,$2)', [b, bid]), /unavailable/)
    assert(await scalar('select arena.open_box($1,$2)', [a, bid]))
    await assert.rejects(db.query('select arena.open_box($1,$2)', [a, bid]), /unavailable/)
    await db.exec('reset role;set role anon')
    await assert.rejects(db.query('select * from arena.wallets'), /permission denied/)
  } finally {
    await db.close()
  }
})
import { storeResult, type Result } from '../../apps/game-server/src/persistence.ts'
test('authoritative storage worker handles retry, KST rotation and rolls back incomplete participants', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
  create role anon;create role authenticated;create role service_role bypassrls;
  create schema auth;
  create table auth.users(id uuid primary key);
  create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
  create function auth.uid() returns uuid language sql stable as $$select null::uuid$$;
  `)
    await db.exec(await readFile('supabase/schema.sql', 'utf8'))
    const a = randomUUID(),
      b = randomUUID()
    await db.query('insert into auth.users values($1),($2)', [a, b])
    await db.exec('set role service_role')
    await db.query("insert into arena.profiles (user_id,display_name) values($1,'a'),($2,'b')", [a, b])
    await db.query('insert into arena.wallets(user_id) values($1),($2)', [a, b])
    await db.exec('select arena.rotate_shop();select arena.rotate_shop()')
    assert.equal((await db.query('select * from arena.shop_rotations')).rows.length, 4)
    const result: Result = {
      id: randomUUID(),
      start: 1,
      end: 120000,
      mode: 'tdm',
      map: 0,
      blue: 4,
      red: 2,
      winner: 0,
      rankedRewards: true,
      players: [a, b].map((uid, i) => ({
        uid,
        team: i,
        kills: 4 - i * 2,
        deaths: 2 + i * 2,
        assists: 0,
        won: !i,
        seconds: 117,
      })),
    }
    await storeResult(db, result)
    await storeResult(db, result)
    assert.equal((await db.query('select * from arena.match_players')).rows.length, 2)
    assert.equal(
      (await db.query<{ coins: number }>('select coins::int from arena.wallets where user_id=$1', [a]))
        .rows[0].coins,
      75,
    )
    result.id = randomUUID()
    result.players[1].uid = randomUUID()
    await assert.rejects(storeResult(db, result), /foreign key/)
    assert.equal((await db.query('select * from arena.matches')).rows.length, 1)
  } finally {
    await db.close()
  }
})
