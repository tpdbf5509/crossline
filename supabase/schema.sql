-- Development schema, reviewed and exercised in isolated PGlite. Not a live migration.
begin;
create schema arena;
revoke all on schema arena from public, anon, authenticated;
grant usage on schema arena to authenticated, service_role;
create table arena.profiles(
 user_id uuid primary key references auth.users(id),
 display_name text not null check(char_length(display_name) between 1 and 14),
 xp bigint not null default 0 check(xp>=0),
 level integer generated always as (1+(xp/1000)::integer) stored,
 settings jsonb not null default '{}', created_at timestamptz not null default now()
);
create table arena.wallets(
 user_id uuid primary key references arena.profiles, coins bigint not null default 0 check(coins>=0),
 tokens bigint not null default 0 check(tokens>=0), version bigint not null default 0
);
create table arena.currency_ledger(
 tx_id uuid primary key default gen_random_uuid(), user_id uuid not null references arena.wallets,
 currency text not null check(currency in ('coins','tokens')), delta bigint not null,
 reason text not null, idempotency_key text not null unique, created_at timestamptz not null default now()
);
create index ledger_owner on arena.currency_ledger(user_id);
create table arena.catalog_items(
 item_id text primary key, kind text not null check(kind in ('skin','emote','title','card')),
 rarity text not null, asset_id text not null, active boolean not null default true
);
create table arena.inventory(
 user_id uuid references arena.profiles, item_id text references arena.catalog_items,
 acquired_at timestamptz not null default now(),primary key(user_id,item_id)
);
create table arena.equipped_items(
 user_id uuid,slot text,item_id text not null,primary key(user_id,slot),
 foreign key(user_id,item_id) references arena.inventory
);
create table arena.shop_rotations(
 rotation_date date,slot smallint,item_id text not null references arena.catalog_items,
 currency text not null check(currency in ('coins','tokens')),price integer not null check(price>0),
 primary key(rotation_date,slot),unique(rotation_date,item_id)
);
create table arena.reward_boxes(
 box_id uuid primary key default gen_random_uuid(),user_id uuid not null references arena.profiles,
 reward_table_version integer not null,opened_at timestamptz,item_id text references arena.catalog_items
);
create index box_owner on arena.reward_boxes(user_id);
create table arena.achievements(achievement_id text primary key,condition_version int not null,reward jsonb not null);
create table arena.user_achievements(
 user_id uuid references arena.profiles,achievement_id text references arena.achievements,progress int not null default 0,
 completed_at timestamptz,primary key(user_id,achievement_id)
);
create table arena.seasons(season_id text primary key,start_at timestamptz not null,end_at timestamptz not null check(end_at>start_at),rules_version int not null);
create table arena.ratings(
 user_id uuid references arena.profiles,season_id text references arena.seasons,
 mmr int not null,tier text not null,matches int not null check(matches>=0),primary key(user_id,season_id)
);
create index rank_by_season on arena.ratings(season_id,mmr desc);
create table arena.matches(
 match_id uuid primary key,mode text not null,map_id text not null,rules_version int not null,
 start_at timestamptz not null,end_at timestamptz not null check(end_at>=start_at),result jsonb not null
);
create table arena.match_players(
 match_id uuid references arena.matches,user_id uuid references arena.profiles,team smallint not null,
 kills int not null check(kills>=0),deaths int not null check(deaths>=0),assists int not null check(assists>=0),
 play_seconds int not null check(play_seconds>=0),vehicle_kills int not null default 0,won boolean not null,
 primary key(match_id,user_id)
);
create index player_history on arena.match_players(user_id,match_id);
create table arena.match_settlements(match_id uuid primary key references arena.matches,processed_at timestamptz not null default now());
create table arena.weapon_stats(user_id uuid references arena.profiles,weapon_id text,usage_seconds int not null,kills int not null,primary key(user_id,weapon_id));
create table arena.friendships(
 requester_id uuid references arena.profiles,target_id uuid references arena.profiles,
 status text not null check(status in ('pending','accepted','blocked')),check(requester_id<>target_id),
 primary key(requester_id,target_id)
);
create index friends_target on arena.friendships(target_id);
create table arena.reports(
 report_id uuid primary key default gen_random_uuid(),reporter_id uuid not null,target_id uuid not null,
 match_id uuid not null,reason text not null check(char_length(reason) between 1 and 500),status text not null default 'open',
 foreign key(match_id,reporter_id) references arena.match_players,foreign key(match_id,target_id) references arena.match_players,
 unique(match_id,reporter_id,target_id),check(reporter_id<>target_id)
);
create table arena.moderation_actions(
 action_id uuid primary key default gen_random_uuid(),admin_id uuid not null references arena.profiles,
 target_id uuid not null references arena.profiles,reason text not null,expires_at timestamptz,created_at timestamptz not null default now()
);
create table arena.bug_reports(bug_id uuid primary key default gen_random_uuid(),user_id uuid not null references arena.profiles,
 description text not null check(char_length(description) between 1 and 2000),client_version text not null,status text not null default 'open');
create table arena.announcements(announcement_id uuid primary key default gen_random_uuid(),title text not null,body text not null,published_at timestamptz);
-- Every table starts closed. Only the trusted service role bypasses RLS.
revoke all on all tables in schema arena from public,anon,authenticated;
grant select,insert,update on all tables in schema arena to service_role;
revoke update on arena.currency_ledger,arena.moderation_actions,arena.match_settlements from service_role;
do $$
declare t text;
begin
 for t in select tablename from pg_tables where schemaname='arena' loop
  execute format('alter table arena.%I enable row level security',t);
 end loop;
 foreach t in array array['profiles','wallets','currency_ledger','inventory','equipped_items','reward_boxes','user_achievements','ratings','match_players','weapon_stats','bug_reports'] loop
  execute format('grant select on arena.%I to authenticated',t);
  execute format('create policy own on arena.%I for select to authenticated using ((select auth.uid())=user_id)',t);
 end loop;
 foreach t in array array['seasons','achievements'] loop
  execute format('grant select on arena.%I to authenticated',t);
  execute format('create policy published on arena.%I for select to authenticated using (true)',t);
 end loop;
end $$;
grant select on arena.friendships,arena.catalog_items,arena.announcements,arena.shop_rotations to authenticated;
create policy member on arena.friendships for select to authenticated using ((select auth.uid()) in (requester_id,target_id));
create policy active on arena.catalog_items for select to authenticated using (active);
create policy published on arena.announcements for select to authenticated using (published_at<=now());
create policy today on arena.shop_rotations for select to authenticated using (rotation_date=(now() at time zone 'Asia/Seoul')::date);

-- Original cosmetics reference the four procedural colour palettes.
insert into arena.catalog_items(item_id,kind,rarity,asset_id) values
 ('코발트','skin','basic','blue'),('라임','skin','basic','lime'),('캔디','skin','basic','cherry'),
 ('라벤더','skin','rare','violet'),('블랙커피','skin','basic','black'),('골든 스타','skin','rare','gold');
insert into arena.achievements values ('첫 승리',1,'{"tokens":5}');
create function arena.rotate_shop() returns void language plpgsql security invoker set search_path='' as $$
declare today date:=(now() at time zone 'Asia/Seoul')::date;
begin
 perform pg_advisory_xact_lock(74821);
 if exists(select 1 from arena.shop_rotations where rotation_date=today) then return; end if;
 insert into arena.shop_rotations
 select today,row_number() over(order by md5(today::text||item_id))::smallint,item_id,
 case when rarity='rare' then 'tokens' else 'coins' end,
 case when rarity='rare' then 5 else 300 end
 from arena.catalog_items where active order by md5(today::text||item_id) limit 4;
end $$;
create function arena.open_box(uid uuid,bid uuid) returns text language plpgsql security invoker set search_path='' as $$
declare prize text;
begin
 perform 1 from arena.reward_boxes where user_id=uid and box_id=bid and opened_at is null for update;
 if not found then raise exception 'box unavailable'; end if;
 select item_id into strict prize from arena.catalog_items where active order by random() limit 1;
 update arena.reward_boxes set item_id=prize,opened_at=now() where box_id=bid;
 insert into arena.inventory(user_id,item_id) values(uid,prize) on conflict do nothing;
 if not found then
   insert into arena.currency_ledger(user_id,currency,delta,reason,idempotency_key) values(uid,'coins',50,'duplicate','box/'||bid);
   update arena.wallets set coins=coins+50,version=version+1 where user_id=uid;
 end if;
 return prize;
end $$;
-- Caller is a trusted settlement worker. Match and participant rows originate on the game server.
create function arena.settle(mid uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare p record; reward int;
begin
 if not exists(select 1 from arena.match_players where match_id=mid) then raise exception 'empty result'; end if;
 insert into arena.match_settlements(match_id) values(mid) on conflict do nothing;
 if not found then return false; end if;
 for p in select * from arena.match_players where match_id=mid order by user_id loop
  reward:=case when p.won then 75 else 50 end;
  insert into arena.currency_ledger(user_id,currency,delta,reason,idempotency_key)
   values(p.user_id,'coins',reward,'match','match/'||mid||'/'||p.user_id);
  update arena.wallets set coins=coins+reward,version=version+1 where user_id=p.user_id;
  update arena.profiles set xp=xp+100 where user_id=p.user_id;
  if p.won then
   insert into arena.user_achievements(user_id,achievement_id,progress,completed_at)
   values(p.user_id,'첫 승리',1,now()) on conflict do nothing;
   if found then
    insert into arena.currency_ledger(user_id,currency,delta,reason,idempotency_key)
    values(p.user_id,'tokens',5,'achievement','first-win/'||p.user_id);
    update arena.wallets set tokens=tokens+5,version=version+1 where user_id=p.user_id;
    insert into arena.reward_boxes(user_id,reward_table_version) values(p.user_id,1);
   end if;
  end if;
 end loop;
 return true;
end $$;
create function arena.purchase(uid uuid,item text,request_id uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare offer record;
begin
 select s.currency,s.price into strict offer from arena.shop_rotations s join arena.catalog_items c using(item_id)
 where s.rotation_date=(now() at time zone 'Asia/Seoul')::date and s.item_id=item and c.active;
 perform 1 from arena.wallets where user_id=uid for update;
 insert into arena.currency_ledger(user_id,currency,delta,reason,idempotency_key)
 values(uid,offer.currency,-offer.price,'purchase','purchase/'||uid||'/'||request_id) on conflict do nothing;
 if not found then return false; end if;
 insert into arena.inventory(user_id,item_id) values(uid,item);
 update arena.wallets set coins=coins-case when offer.currency='coins' then offer.price else 0 end,
 tokens=tokens-case when offer.currency='tokens' then offer.price else 0 end,version=version+1 where user_id=uid;
 return true;
end $$;
-- Only a private backend role with separately reviewed column-level access to
-- auth.sessions can run this query. No privileges on auth are changed here.
create function arena.session_active(uid uuid,sid uuid) returns boolean
 language sql stable security invoker set search_path='' as $$
 select exists(select 1 from auth.sessions where id=sid and user_id=uid and (not_after is null or not_after>now()));
$$;
grant delete on arena.friendships to service_role;
revoke all on all functions in schema arena from public,anon,authenticated;
grant execute on function arena.open_box(uuid,uuid),arena.rotate_shop(),arena.session_active(uuid,uuid),arena.settle(uuid),arena.purchase(uuid,text,uuid) to service_role;
commit;
