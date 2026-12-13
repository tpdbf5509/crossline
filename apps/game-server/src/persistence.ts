import { Pool } from 'pg'
import { setTimeout as sleep } from 'node:timers/promises'
import { Identity, uuid } from './auth.ts'
import type { Room } from './room.ts'
import { mapVersion, VERSION } from '../../../packages/game-config/index.ts'
export interface Result {
  id: string
  start: number
  end: number
  mode: string
  map: number
  blue: number
  red: number
  winner: number
  rankedRewards: boolean
  players: {
    uid: string
    team: number
    kills: number
    deaths: number
    assists: number
    won: boolean
    seconds: number
  }[]
}
export interface Query {
  query(sql: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>
}
export async function storeResult(db: Query, r: Result) {
  await db.query('begin')
  try {
    const { rows } = await db.query(
      'insert into arena.matches values($1,$2,$3,$4,$5,$6,$7) on conflict do nothing returning match_id',
      [
        r.id,
        r.mode,
        mapVersion + '-' + r.map,
        VERSION,
        new Date(r.start),
        new Date(r.end),
        JSON.stringify({ blue: r.blue, red: r.red, winner: r.winner }),
      ],
    )
    if (rows.length) {
      for (const p of r.players) {
        await db.query('insert into arena.match_players values ($1,$2,$3,$4,$5,$6,$7,0,$8)', [
          r.id,
          p.uid,
          p.team,
          p.kills,
          p.deaths,
          p.assists,
          p.seconds,
          p.won,
        ])
      }
      if (r.rankedRewards && r.players.length >= 2) await db.query('select arena.settle($1)', [r.id])
    }
    await db.query('commit')
  } catch (e) {
    await db.query('rollback')
    throw e
  }
}
export class Services {
  db: Pool
  identity: Identity
  pending = new Set<Promise<void>>()
  failures = 0
  constructor(public config: { url: string; key: string; database: string }) {
    this.identity = new Identity(config.url)
    this.db = new Pool({
      connectionString: config.database,
      max: 4,
      connectionTimeoutMillis: 4000,
      ssl: { rejectUnauthorized: true },
      statement_timeout: 5000,
    })
    this.db.on('error', () => {
      this.failures++
    })
  }
  async authorize(token: string) {
    const claim = await this.identity.verify(token)
    const { rows } = await this.db.query('select arena.session_active($1,$2) as active', [
      claim.uid,
      claim.session,
    ])
    if (!rows[0]?.active) throw Error('세션 거부')
    return claim
  }
  async paint(uid: string) {
    const q = await this.db.query(
      "select asset_id from arena.equipped_items join arena.catalog_items using(item_id) where user_id=$1 and slot='paint'",
      [uid],
    )
    return q.rows[0]?.asset_id
  }
  async register(uid: string, name: string) {
    await this.db.query(
      `with owner as (
   insert into arena.profiles(user_id,display_name) values ($1,$2)
   on conflict(user_id) do update set display_name=excluded.display_name returning user_id)
   insert into arena.wallets(user_id) select user_id from owner on conflict do nothing`,
      [uid, name],
    )
  }
  enqueue(r: Result) {
    const job = this.persist(r).finally(() => this.pending.delete(job))
    this.pending.add(job)
  }
  async persist(r: Result) {
    for (let i = 0; i < 4; i++) {
      try {
        const db = await this.db.connect()
        try {
          await storeResult(db, r)
          return
        } finally {
          db.release()
        }
      } catch {
        this.failures++
        if (i < 3) await sleep(350 * 2 ** i)
      }
    }
    console.error('경기 저장 재시도 한도 초과')
  }
  async account(uid: string, m: Record<string, unknown>) {
    const db = this.db
    let prize: string | undefined
    if (m.action === 'open' && typeof m.box === 'string' && uuid.test(m.box)) {
      prize = (await db.query('select arena.open_box($1,$2) as prize', [uid, m.box])).rows[0].prize
    } else if (m.action === 'equip' && typeof m.item === 'string' && m.item.length <= 64) {
      await db.query(
        "insert into arena.equipped_items values ($1,'paint',$2) on conflict (user_id,slot) do update set item_id=excluded.item_id",
        [uid, m.item],
      )
    } else if (
      m.action === 'purchase' &&
      typeof m.item === 'string' &&
      m.item.length <= 64 &&
      typeof m.request === 'string' &&
      uuid.test(m.request)
    ) {
      await db.query('select arena.purchase($1,$2,$3)', [uid, m.item, m.request])
    } else if (m.action === 'bug' && typeof m.description === 'string' && m.description.length <= 2000) {
      await db.query('insert into arena.bug_reports(user_id,description,client_version) values($1,$2,$3)', [
        uid,
        m.description,
        String(VERSION),
      ])
    } else if (
      m.action === 'report' &&
      typeof m.target === 'string' &&
      typeof m.match === 'string' &&
      uuid.test(m.target) &&
      uuid.test(m.match) &&
      typeof m.reason === 'string' &&
      m.reason.length <= 500
    ) {
      await db.query('insert into arena.reports(reporter_id,target_id,match_id,reason) values($1,$2,$3,$4)', [
        uid,
        m.target,
        m.match,
        m.reason,
      ])
    } else if (m.action === 'friend' && typeof m.target === 'string' && uuid.test(m.target)) {
      if (m.op === 'request')
        await db.query("insert into arena.friendships values ($1,$2,'pending') on conflict do nothing", [
          uid,
          m.target,
        ])
      else if (m.op === 'accept')
        await db.query(
          "update arena.friendships set status='accepted' where requester_id=$2 and target_id=$1 and status='pending'",
          [uid, m.target],
        )
      else if (m.op === 'remove')
        await db.query(
          'delete from arena.friendships where (requester_id,target_id) in (($1::uuid,$2::uuid),($2::uuid,$1::uuid))',
          [uid, m.target],
        )
      else throw Error('action')
    } else if (m.action !== 'account') throw Error('action')
    if (m.action === 'account') await db.query('select arena.rotate_shop()')
    const boxes = await db.query(
      'select box_id from arena.reward_boxes where user_id=$1 and opened_at is null',
      [uid],
    )
    const chances = await db.query('select item_id from arena.catalog_items where active order by item_id')
    const achievements = await db.query(
      'select achievement_id from arena.user_achievements where user_id=$1 and completed_at is not null',
      [uid],
    )
    const profile = await db.query(
      'select display_name,xp,level,coins,tokens from arena.profiles join arena.wallets using(user_id) where user_id=$1',
      [uid],
    )
    const history = await db.query(
      `select p.match_id,p.kills,p.deaths,p.assists,p.won,m.mode,m.end_at,
    (select json_agg(json_build_object('id',op.user_id,'name',u.display_name)) from arena.match_players op join arena.profiles u using(user_id) where op.match_id=p.match_id and op.user_id<>p.user_id) as others
    from arena.match_players p join arena.matches m using(match_id)
    where p.user_id=$1 order by m.end_at desc limit 10`,
      [uid],
    )
    const inventory = await db.query(
      'select i.item_id,c.asset_id,e.slot from arena.inventory i join arena.catalog_items c using(item_id) left join arena.equipped_items e on e.item_id=i.item_id and e.user_id=i.user_id where i.user_id=$1',
      [uid],
    )
    const offers = await db.query(
      "select item_id,currency,price from arena.shop_rotations join arena.catalog_items using(item_id) where active and rotation_date=(now() at time zone 'Asia/Seoul')::date order by slot",
    )
    const friends = await db.query(
      `select f.status,f.target_id=$1 as incoming,p.display_name,p.user_id from arena.friendships f join arena.profiles p on p.user_id=case when f.requester_id=$1 then f.target_id else f.requester_id end where $1 in(f.requester_id,f.target_id) limit 100`,
      [uid],
    )
    return {
      prize,
      boxes: boxes.rows,
      chances: chances.rows,
      achievements: achievements.rows,
      profile: profile.rows[0],
      history: history.rows,
      inventory: inventory.rows,
      offers: offers.rows,
      friends: friends.rows,
    }
  }
  async close() {
    await Promise.allSettled(this.pending)
    await this.db.end()
  }
}
export function resultFor(r: Room, winner: number): Result {
  const end = Date.now(),
    players = [...r.players.values()],
    highest = Math.max(...players.map((p) => p.kills))
  return {
    id: r.matchId,
    start: r.started,
    end,
    mode: r.rules.mode,
    map: r.rules.map,
    blue: r.state.blue,
    red: r.state.red,
    winner,
    rankedRewards: r.rewardable && end - r.started >= 60000,
    players: players.flatMap((p) => {
      const s = r.seats.get(p.id)
      if (!s?.uid) return []
      const won = r.team
        ? p.team
          ? r.state.red > r.state.blue
          : r.state.blue > r.state.red
        : r.rules.mode === 'royale'
          ? p.id === winner
          : p.kills === highest && players.filter((q) => q.kills === highest).length === 1
      return [
        {
          uid: s.uid,
          kills: p.kills,
          deaths: p.deaths,
          assists: p.assists,
          team: p.team,
          won,
          seconds: Math.max(0, Math.floor((end - Math.max(s.joined, r.started)) / 1000)),
        },
      ]
    }),
  }
}
