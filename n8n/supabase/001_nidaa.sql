-- نداء: قاعدة بيانات التجربة.
-- كل الجداول في schema خاص (nidaa) غير معروض على الـ API، وعليها RLS من غير أي policy، ومسحوبة من anon و authenticated.
-- الباب الوحيد هو public.nidaa_api، ولازم مفتاح السيرفر اللي n8n بس معاه.
create schema if not exists nidaa;
revoke all on schema nidaa from public, anon, authenticated;

create table nidaa.settings (key text primary key, value text not null);
create table nidaa.users (
  user_id text primary key check (user_id ~ '^[0-9A-HJKMNP-TV-Z]{16}$'), secret_hash text not null, nickname text not null check (length(nickname) between 2 and 40),
  photo text not null default '' check (length(photo) <= 40000), photo_key text not null default '', lat numeric(5,2) not null, lon numeric(5,2) not null,
  visible boolean not null default false, hidden boolean not null default false, invite text not null unique, invited_by text not null default '',
  demo boolean not null default false, joined_at timestamptz not null default now(), seen_at timestamptz not null default now());
create table nidaa.organizers (
  organizer_id text primary key, user_id text unique, name text not null, code text not null unique, verified boolean not null default false, demo boolean not null default false);
create table nidaa.ambassadors (
  user_id text primary key check (user_id ~ '^[0-9A-HJKMNP-TV-Z]{16}$'), secret_hash text not null, nickname text not null, university text not null, faculty text not null default '',
  community text not null default '', role text not null default '', why text not null default '', status text not null default 'pending' check (status in ('pending','approved','rejected')), applied_at timestamptz not null default now());
create table nidaa.communities (
  id text primary key check (id ~ '^[0-9A-HJKMNP-TV-Z]{8}$'), name text not null, university text not null, category text not null, lat numeric(5,2) not null, lon numeric(5,2) not null,
  leader_id text references nidaa.users on delete set null, status text not null default 'pending' check (status in ('pending','approved','rejected')), example boolean not null default false, created_at timestamptz not null default now());
create table nidaa.members (
  community_id text not null references nidaa.communities on delete cascade, user_id text not null references nidaa.users on delete cascade,
  ref text not null unique, role text not null default 'member' check (role in ('member','organizer','lead')), joined_at timestamptz not null default now(), primary key (community_id, user_id));
create table nidaa.campaigns (
  campaign_id text primary key, organizer_id text references nidaa.organizers on delete set null, community_id text references nidaa.communities on delete set null,
  name text not null, type text not null, lat numeric(6,3) not null, lon numeric(6,3) not null, radius_km int not null default 15, started_at timestamptz not null default now(),
  ends_at timestamptz not null, status text not null default 'live' check (status in ('live','ended')), notified int not null default 0, demo boolean not null default false);
create unique index one_live_campaign on nidaa.campaigns (organizer_id) where status = 'live';
create table nidaa.checkins (
  campaign_id text not null references nidaa.campaigns on delete cascade, donor text not null, at timestamptz not null default now(), primary key (campaign_id, donor));
create table nidaa.certificates (
  number text primary key, user_id text not null references nidaa.ambassadors on delete cascade, name text not null, title text not null, community text not null default '',
  campaigns int not null, people int not null, issued_at timestamptz not null default now(), revoked boolean not null default false);
create index on nidaa.users (invited_by); create index on nidaa.members (user_id); create index on nidaa.checkins (donor);
create index on nidaa.campaigns (community_id); create index on nidaa.communities (leader_id); create index on nidaa.certificates (user_id);

do $$ declare t text; begin
  foreach t in array array['settings','users','organizers','ambassadors','communities','members','campaigns','checkins','certificates'] loop
    execute format('alter table nidaa.%I enable row level security', t);
    execute format('revoke all on nidaa.%I from public, anon, authenticated', t);
  end loop; end $$;

create function nidaa.hash(v text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(v, 'UTF8')), 'hex') $$;
create function nidaa.no(e text) returns jsonb language sql immutable set search_path = '' as $$ select jsonb_build_object('ok', false, 'error', e) $$;
create function nidaa.num(p jsonb, k text, a numeric, b numeric) returns numeric language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p -> k) = 'number' then case when (p ->> k)::numeric between a and b then (p ->> k)::numeric end end $$;
create function nidaa.txt(p jsonb, k text, n int) returns text language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p -> k) = 'string' then left(btrim(regexp_replace(p ->> k, '[<>[:cntrl:]]', '', 'g')), n) else '' end $$;
-- رقم طويل أو @ معناه غالباً موبايل أو رقم قومي أو إيميل
create function nidaa.personal(v text) returns boolean language sql immutable set search_path = '' as $$ select coalesce(v ~ '([0-9٠-٩][ .-]?){7,}|@', false) $$;
create function nidaa.rid(n int) returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ', get_byte(b, i) % 32 + 1, 1), '') from (select uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()) as b) x, unnest((array[0,1,2,3,4,5,7,9,10,11,12,13,14,15,16,17])[1:n]) i $$;
create function nidaa.km(a1 numeric, o1 numeric, a2 numeric, o2 numeric) returns numeric language sql immutable set search_path = '' as $$
  select round((12742 * asin(sqrt(least(1, power(sin(radians((a2 - a1)::float8) / 2), 2) + cos(radians(a1::float8)) * cos(radians(a2::float8)) * power(sin(radians((o2 - o1)::float8) / 2), 2)))))::numeric, 1) $$;
create function nidaa.iso(t timestamptz) returns text language sql immutable set search_path = '' as $$ select to_char(t at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') $$;
-- النقط من سجلات السيرفر، ومفيش نقط على التبرع نفسه
create function nidaa.points(u nidaa.users) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('join', 20, 'attend', 50 * (select count(*) from nidaa.checkins c where c.donor = u.user_id),
    'invite', 30 * least(10, (select count(*) from nidaa.users x where x.invited_by = u.invite)),
    'volunteer', case when exists (select 1 from nidaa.ambassadors a where a.user_id = u.user_id and a.secret_hash = u.secret_hash and a.status = 'approved') then 30 else 0 end) $$;
create function nidaa.total(j jsonb) returns int language sql immutable set search_path = '' as $$ select sum(value::int)::int from jsonb_each_text(j) $$;
create function nidaa.community(c nidaa.communities, me text) returns jsonb language sql stable set search_path = '' as $$
  with m as (select count(*) n from nidaa.members where community_id = c.id), g as (select count(*) n, count(*) filter (where a > 0) held, coalesce(sum(a), 0) a from
    (select (select count(*) from nidaa.checkins k where k.campaign_id = x.campaign_id) a from nidaa.campaigns x where x.community_id = c.id) q)
  select jsonb_build_object('id', c.id, 'name', c.name, 'university', c.university, 'category', c.category, 'lat', c.lat, 'lon', c.lon, 'members', m.n, 'campaigns', g.n,
    'points', 20 * m.n + 100 * g.held + 10 * g.a, 'leader', coalesce((select nickname from nidaa.users u where u.user_id = c.leader_id and not u.hidden), ''),
    'leader_verified', exists (select 1 from nidaa.ambassadors a join nidaa.users u using (user_id, secret_hash) where a.user_id = c.leader_id and a.status = 'approved'),
    'example', c.example, 'status', c.status, 'joined', exists (select 1 from nidaa.members where community_id = c.id and user_id = me)) from m, g $$;
create function nidaa.me_and_people(u nidaa.users, radius numeric) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('ok', true, 'me', jsonb_build_object('nickname', u.nickname, 'photo_key', u.photo_key, 'visible', u.visible, 'points', nidaa.total(nidaa.points(u)), 'breakdown', nidaa.points(u)),
    'people', coalesce((select jsonb_agg(jsonb_build_object('nickname', x.nickname, 'photo_key', x.photo_key, 'lat', x.lat, 'lon', x.lon, 'distance_km', x.d, 'points', nidaa.total(nidaa.points(x.row)), 'demo', x.demo) order by x.d, x.joined_at)
      from (select o.*, o as row, nidaa.km(u.lat, u.lon, o.lat, o.lon) d from nidaa.users o where o.user_id <> u.user_id and o.visible and not o.hidden and o.seen_at > now() - interval '30 days'
        and nidaa.km(u.lat, u.lon, o.lat, o.lon) <= radius order by d, o.joined_at limit 30) x), '[]')) $$;

create function public.nidaa_api(p_key text, p_action text, p_input jsonb, p_demo boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = '' as $fn$
declare
  p jsonb := case when jsonb_typeof(p_input) = 'object' then p_input else '{}' end;
  v_id text := p ->> 'id'; v_hash text; u nidaa.users; a nidaa.ambassadors; o nidaa.organizers; c nidaa.campaigns; g nidaa.communities; m nidaa.members;
  v_name text; v_lat numeric; v_lon numeric; v_text text; v_n int; v_new boolean; r jsonb;
begin
  if p_key is null or not exists (select 1 from nidaa.settings s where s.key = 'server_key_hash' and s.value = nidaa.hash(p_key)) then return nidaa.no('غير مسموح'); end if;
  if octet_length(p::text) > 60000 then return nidaa.no('الطلب أكبر من المسموح'); end if;

  -- ===== مفتوح: اللوحة، تسجيل الوصول، الصور، التحقق من شهادة
  if p_action = 'live' then
    select jsonb_build_object('ok', true, 'count', count(*), 'campaigns', coalesce(jsonb_agg(jsonb_build_object('id', x.campaign_id, 'name', x.name, 'type', x.type, 'lat', x.lat, 'lon', x.lon,
      'started_at', nidaa.iso(x.started_at), 'ends_at', nidaa.iso(x.ends_at), 'community', coalesce(x.community_id, ''), 'community_name', coalesce((select q.name from nidaa.communities q where q.id = x.community_id), '')) order by x.started_at desc), '[]'))
      into r from nidaa.campaigns x where x.status = 'live' and x.ends_at > now();
    return r;
  elsif p_action = 'checkin' then
    select * into c from nidaa.campaigns x where x.status = 'live' and x.ends_at > now() and (x.campaign_id = p ->> 'campaign' or (p_demo and p ->> 'campaign' = 'LATEST' and x.demo)) order by x.started_at desc limit 1 for update;
    if not found then return nidaa.no('الحملة مش موجودة أو خلصت'); end if;
    v_text := p ->> 'donor';
    if v_text is null or v_text !~ '^[0-9A-HJKMNP-TV-Z]{16}$' or (v_text like 'DEM0%' and not p_demo) then return nidaa.no('كود المتبرع غير صحيح'); end if;
    select count(*), coalesce(bool_and(k.donor <> v_text), true) into v_n, v_new from nidaa.checkins k where k.campaign_id = c.campaign_id;
    if v_new and v_n >= 500 then return nidaa.no('الحملة وصلت للحد الأقصى'); end if;
    insert into nidaa.checkins (campaign_id, donor) values (c.campaign_id, v_text) on conflict do nothing;
    return jsonb_build_object('ok', true, 'count', v_n + v_new::int);
  elsif p_action = 'photos' then
    if jsonb_typeof(p -> 'keys') is distinct from 'array' or jsonb_array_length(p -> 'keys') > 20 then return nidaa.no('الطلب غير صحيح'); end if;
    select jsonb_build_object('ok', true, 'photos', coalesce(jsonb_object_agg(x.photo_key, x.photo), '{}')) into r from nidaa.users x
      where x.photo_key <> '' and x.visible and not x.hidden and x.photo_key in (select jsonb_array_elements_text(p -> 'keys'));
    return r;
  elsif p_action = 'certificate' then
    select jsonb_build_object('ok', true, 'valid', not t.revoked, 'number', t.number, 'name', t.name, 'title', t.title, 'community', t.community, 'campaigns', t.campaigns, 'people', t.people, 'issued_at', nidaa.iso(t.issued_at))
      into r from nidaa.certificates t where t.number = p ->> 'number';
    return coalesce(r, nidaa.no('مفيش شهادة بالرقم ده'));

  -- ===== المنظم: بالكود
  elsif p_action in ('publish', 'end', 'checkins') then
    select * into o from nidaa.organizers x where x.code = btrim(p ->> 'code');
    if not found or (o.demo and not p_demo) then return nidaa.no('كود المنظم غير صحيح'); end if;
    if not o.verified then return nidaa.no('حساب المنظم لسه تحت المراجعة'); end if;
    perform pg_advisory_xact_lock(hashtext('nidaa-org-' || o.organizer_id));
    if p_action = 'checkins' then
      if not exists (select 1 from nidaa.campaigns x where x.campaign_id = p ->> 'campaign' and x.organizer_id = o.organizer_id) then return nidaa.no('الحملة دي مش تبعك'); end if;
      select jsonb_build_object('ok', true, 'count', count(*), 'arrivals', coalesce(jsonb_agg(jsonb_build_object('donor', k.donor, 'at', nidaa.iso(k.at)) order by k.at), '[]')) into r from nidaa.checkins k where k.campaign_id = p ->> 'campaign';
      return r;
    end if;
    update nidaa.campaigns x set status = 'ended' where x.organizer_id = o.organizer_id and x.status = 'live' and x.ends_at <= now();
    select * into c from nidaa.campaigns x where x.organizer_id = o.organizer_id and x.status = 'live';
    if p_action = 'end' then
      if not found or (p ? 'id' and p ->> 'id' is distinct from c.campaign_id) then return nidaa.no('مفيش حملة شغالة بالكود ده'); end if;
      update nidaa.campaigns x set status = 'ended', ends_at = now() where x.campaign_id = c.campaign_id returning * into c;
    else
      v_lat := round(nidaa.num(p, 'lat', 21.5, 32), 3); v_lon := round(nidaa.num(p, 'lon', 24.5, 37.5), 3);
      if v_lat is null or v_lon is null then return nidaa.no('الموقع مش واضح أو بره مصر'); end if;
      v_text := nullif(p ->> 'community', '');
      -- كود من الفريق نفسه (من غير حساب سفير) ينشر لأي كوميونيتي معتمد، والسفير لكوميونيتي هو عضو فيه
      if v_text is not null and not exists (select 1 from nidaa.communities w where w.id = v_text and w.status = 'approved' and (o.user_id is null or exists (select 1 from nidaa.members q where q.community_id = w.id and q.user_id = o.user_id))) then return nidaa.no('انضم للكوميونيتي الأول'); end if;
      v_name := coalesce(nullif(nidaa.txt(p, 'name', 80), ''), 'حملة ' || o.name);
      insert into nidaa.campaigns (campaign_id, organizer_id, community_id, name, type, lat, lon, ends_at, demo)
        values (coalesce(c.campaign_id, 'CMP-' || nidaa.rid(12)), o.organizer_id, v_text, v_name, case when p ->> 'type' in ('جامعة', 'مستشفى', 'مؤسسة') then p ->> 'type' else 'أخرى' end, v_lat, v_lon, now() + interval '6 hours', p_demo)
        on conflict (campaign_id) do update set name = excluded.name, type = excluded.type, lat = excluded.lat, lon = excluded.lon, ends_at = excluded.ends_at, community_id = excluded.community_id returning * into c;
    end if;
    return jsonb_build_object('ok', true, 'campaign', jsonb_build_object('campaign_id', c.campaign_id, 'name', c.name, 'type', c.type, 'lat', c.lat, 'lon', c.lon, 'radius_km', c.radius_km,
      'started_at', nidaa.iso(c.started_at), 'ends_at', nidaa.iso(c.ends_at), 'status', c.status, 'community', coalesce(c.community_id, '')));

  -- ===== المراجعة الداخلية: من n8n بس، ومالهاش عنوان عام
  elsif p_action = 'pending' then
    select jsonb_build_object('ok', true, 'items', coalesce(jsonb_agg(q.j order by q.t), '[]')) into r from (
      select x.applied_at t, jsonb_build_object('kind', 'سفير', 'ref', x.user_id, 'name', x.nickname, 'university', x.university, 'details', concat_ws(' | ', nullif(x.faculty, ''), nullif(x.community, ''), nullif(x.role, ''), nullif(x.why, ''))) j from nidaa.ambassadors x where x.status = 'pending'
      union all select x.created_at, jsonb_build_object('kind', 'كوميونيتي', 'ref', x.id, 'name', x.name, 'university', x.university, 'details', x.category) from nidaa.communities x where x.status = 'pending') q;
    return r;
  elsif p_action = 'decide' then
    if coalesce(p ->> 'decision', '') not in ('approved', 'rejected') then return nidaa.no('القرار غير معروف'); end if;
    if p ->> 'kind' = 'كوميونيتي' then
      update nidaa.communities x set status = p ->> 'decision' where x.id = p ->> 'ref' and x.status = 'pending'; get diagnostics v_n = row_count;
    else
      update nidaa.ambassadors x set status = p ->> 'decision' where x.user_id = p ->> 'ref' and x.status = 'pending' returning * into a; get diagnostics v_n = row_count;
      if v_n = 1 and a.status = 'approved' then
        insert into nidaa.organizers (organizer_id, user_id, name, code, verified) values ('AMB-' || nidaa.rid(12), a.user_id, a.nickname, lower(nidaa.rid(4) || '-' || nidaa.rid(4) || '-' || nidaa.rid(4)), true) on conflict (user_id) do nothing;
      end if;
    end if;
    return jsonb_build_object('ok', v_n = 1, 'ref', p ->> 'ref');
  elsif p_action = 'demo_reset' then -- بيمسح التجريبي بس
    delete from nidaa.campaigns x where x.demo; delete from nidaa.users x where x.demo; delete from nidaa.communities x where x.example and x.id not like 'DEM0%';
    delete from nidaa.ambassadors x where x.user_id like 'DEM0%'; delete from nidaa.organizers x where x.user_id like 'DEM0%'; delete from nidaa.organizers x where x.demo and x.user_id is null;
    insert into nidaa.organizers (organizer_id, name, code, verified, demo) values ('SYN-ORG1', 'أسرة كلية الصيدلة (تجريبي)', 'DEMO-PHARMA', true, true), ('SYN-ORG2', 'بنك دم متنقل (تجريبي)', 'DEMO-MOBILE', true, true), ('SYN-ORG3', 'منظم تحت المراجعة (تجريبي)', 'DEMO-PENDING', false, true);
    insert into nidaa.campaigns (campaign_id, organizer_id, name, type, lat, lon, started_at, ends_at, demo) values ('CMP-SYN-0001', 'SYN-ORG2', 'بنك دم متنقل - المنصورة (تجريبي)', 'أخرى', 31.041, 31.357, now() - interval '1 hour', now() + interval '5 hours', true);
    insert into nidaa.users (user_id, secret_hash, nickname, lat, lon, visible, invite, invited_by, demo)
      select 'DEM0PEER0000000' || i, 'demo', n || ' (تجريبي)', la, lo, true, 'DEM0PE0' || i, case when i > 4 then 'DEM0PE01' else '' end, true
      from (values (1, 'قمر', 31.04, 31.38), (2, 'نسمة', 31.06, 31.36), (3, 'بطل الدلتا', 31.02, 31.40), (4, 'ليل', 31.10, 31.34), (5, 'موجة', 30.98, 31.42), (6, 'شمس', 31.04, 31.30)) v(i, n, la, lo);
    -- أمثلة عليها علامة example: مش كوميونيتيز حقيقية ومفيش جامعة وافقت عليها
    insert into nidaa.communities (id, name, university, category, lat, lon, status, example) values
      ('DEM0C0M1', 'مجتمع نداء، صيدلة (مثال)', 'جامعة المنصورة الجديدة', 'صيدلة', 31.46, 31.46, 'approved', true), ('DEM0C0M2', 'مجتمع نداء، تمريض (مثال)', 'جامعة المنصورة الأهلية', 'تمريض', 31.45, 31.48, 'approved', true),
      ('DEM0C0M3', 'مجتمع نداء، طب (مثال)', 'جامعة المنصورة', 'طب', 31.04, 31.36, 'approved', true), ('DEM0C0M4', 'مجتمع نداء، صيدلة (مثال)', 'جامعة الدلتا', 'صيدلة', 31.44, 31.49, 'approved', true),
      ('DEM0C0M5', 'مجتمع نداء، متطوعين (مثال)', 'جامعة حورس', 'متطوعين', 31.45, 31.66, 'approved', true) on conflict (id) do nothing;
    return jsonb_build_object('ok', true, 'organizers', 3, 'campaigns', 1, 'users', 6, 'communities', 5);
  end if;

  -- ===== من هنا: كل موبايل بسره الخاص
  if p_action not in ('save', 'nearby', 'delete', 'apply', 'status', 'communities', 'community_create', 'join', 'leave', 'community_mine', 'community_role', 'certificate_issue') then return nidaa.no('الطلب غير معروف'); end if;
  if p_action <> 'communities' or p ? 'id' then
    if v_id is null or v_id !~ '^[0-9A-HJKMNP-TV-Z]{16}$' or (v_id like 'DEM0%' and not p_demo) then return nidaa.no('كود المستخدم غير صحيح'); end if;
    if coalesce(p ->> 'secret', '') !~ '^[A-Za-z0-9_-]{32,64}$' then return nidaa.no('سر الموبايل ناقص'); end if;
    v_hash := nidaa.hash(p ->> 'secret');
    perform pg_advisory_xact_lock(hashtext('nidaa-user-' || v_id));
    select * into u from nidaa.users x where x.user_id = v_id;
    if found and u.secret_hash <> v_hash then return nidaa.no('الموبايل ده مش صاحب الحساب'); end if;
    select * into a from nidaa.ambassadors x where x.user_id = v_id;
    if found and a.secret_hash <> v_hash then
      if p_action in ('apply', 'status') then return nidaa.no('الموبايل ده مش صاحب الطلب'); end if;
      a := null;
    end if;
  end if;

  if p_action = 'save' then
    if p -> 'consent' is distinct from 'true'::jsonb then return nidaa.no('لازم موافقتك الأول'); end if;
    v_name := nidaa.txt(p, 'nickname', 40);
    if length(v_name) < 2 or nidaa.personal(p ->> 'nickname') then return nidaa.no('اكتب اسمك من غير أرقام طويلة'); end if;
    v_lat := nidaa.num(p, 'lat', 21.5, 32); v_lon := nidaa.num(p, 'lon', 24.5, 37.5);
    if v_lat is null or v_lon is null then return nidaa.no('الموقع مش واضح أو بره مصر'); end if;
    v_lat := round(v_lat / 0.02) * 0.02; v_lon := round(v_lon / 0.02) * 0.02; -- شبكة حوالي 2 كم: المنطقة بس
    if coalesce(p ->> 'invite', '') !~ '^[0-9A-HJKMNP-TV-Z]{8}$' then return nidaa.no('كود الدعوة غير صحيح'); end if;
    if p ? 'photo' and coalesce(p ->> 'photo', '') <> '' and (length(p ->> 'photo') > 40000 or p ->> 'photo' !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$') then return nidaa.no('الصورة غير مناسبة أو كبيرة'); end if;
    if u.user_id is null then
      if (select count(*) from nidaa.users) >= 5000 then return nidaa.no('التجربة وصلت للحد الأقصى'); end if;
      select x.invite into v_text from nidaa.users x where x.invite = p ->> 'invited_by' and x.invite <> p ->> 'invite';
      insert into nidaa.users (user_id, secret_hash, nickname, lat, lon, visible, invite, invited_by, demo)
        values (v_id, v_hash, v_name, v_lat, v_lon, p -> 'visible' = 'true'::jsonb, p ->> 'invite', coalesce(v_text, ''), p_demo) on conflict (invite) do nothing returning * into u;
      if u.user_id is null then return nidaa.no('كود الدعوة مستخدم'); end if;
    end if;
    update nidaa.users x set nickname = v_name, lat = v_lat, lon = v_lon, visible = coalesce(p -> 'visible' = 'true'::jsonb, false), seen_at = now(),
      photo_key = case when not p ? 'photo' or p ->> 'photo' = x.photo then x.photo_key when coalesce(p ->> 'photo', '') = '' then '' else nidaa.rid(12) end,
      photo = case when p ? 'photo' then coalesce(p ->> 'photo', '') else x.photo end where x.user_id = v_id returning * into u;
    return nidaa.me_and_people(u, coalesce(nidaa.num(p, 'radius_km', 1, 50), 15));
  elsif p_action = 'delete' then
    if u.user_id is null and a.user_id is null then return nidaa.no('مفيش حساب بالكود ده'); end if;
    if a.user_id is not null then
      update nidaa.campaigns x set status = 'ended', ends_at = least(x.ends_at, now()), name = 'حملة سابقة' where x.organizer_id in (select q.organizer_id from nidaa.organizers q where q.user_id = v_id);
      delete from nidaa.organizers x where x.user_id = v_id; delete from nidaa.ambassadors x where x.user_id = v_id;
    end if;
    if u.user_id is not null then
      delete from nidaa.checkins x where x.donor = v_id; delete from nidaa.communities x where x.leader_id = v_id and x.status <> 'approved';
      update nidaa.users x set invited_by = '' where x.invited_by = u.invite; delete from nidaa.users x where x.user_id = v_id;
    end if;
    return jsonb_build_object('ok', true, 'deleted', true);
  elsif p_action = 'apply' then
    if p -> 'consent' is distinct from 'true'::jsonb then return nidaa.no('لازم موافقتك الأول'); end if;
    if exists (select 1 from unnest(array['nickname', 'university', 'faculty', 'community', 'role', 'why']) k where nidaa.personal(p ->> k)) then return nidaa.no('من غير أرقام موبايل أو رقم قومي أو إيميل'); end if;
    if length(nidaa.txt(p, 'nickname', 40)) < 2 then return nidaa.no('اكتب اسمك'); end if;
    if length(nidaa.txt(p, 'university', 80)) < 2 then return nidaa.no('اكتب جامعتك'); end if;
    if a.user_id is null and (select count(*) from nidaa.ambassadors) >= 1000 then return nidaa.no('باب التقديم مقفول دلوقتي'); end if;
    insert into nidaa.ambassadors as x (user_id, secret_hash, nickname, university, faculty, community, role, why)
      values (v_id, v_hash, nidaa.txt(p, 'nickname', 40), nidaa.txt(p, 'university', 80), nidaa.txt(p, 'faculty', 80), nidaa.txt(p, 'community', 80), nidaa.txt(p, 'role', 80), nidaa.txt(p, 'why', 300))
      on conflict (user_id) do update set nickname = excluded.nickname, university = excluded.university, faculty = excluded.faculty, community = excluded.community, role = excluded.role, why = excluded.why where x.status = 'pending';
    return jsonb_build_object('ok', true, 'status', (select x.status from nidaa.ambassadors x where x.user_id = v_id));
  elsif p_action = 'status' or p_action = 'certificate_issue' then
    if a.user_id is null then return case when p_action = 'status' then jsonb_build_object('ok', true, 'status', 'none') else nidaa.no('الشهادة للسفراء المعتمدين') end; end if;
    if a.status <> 'approved' then return case when p_action = 'status' then jsonb_build_object('ok', true, 'status', a.status) else nidaa.no('الشهادة للسفراء المعتمدين') end; end if;
    select * into o from nidaa.organizers x where x.user_id = v_id;
    select jsonb_build_object('campaigns', count(*) filter (where n > 0), 'arrivals', coalesce(sum(n), 0)) into r from (select (select count(*) from nidaa.checkins k where k.campaign_id = x.campaign_id) n from nidaa.campaigns x where x.organizer_id = o.organizer_id) q;
    if p_action = 'status' then return jsonb_build_object('ok', true, 'status', 'approved', 'code', o.code) || r; end if;
    if p -> 'consent' is distinct from 'true'::jsonb then return nidaa.no('لازم توافق إن اسمك يظهر لأي حد معاه رقم الشهادة'); end if;
    if (r ->> 'campaigns')::int < 1 then return nidaa.no('الشهادة بعد أول حملة يوصلها متبرعين'); end if;
    update nidaa.certificates x set revoked = true where x.user_id = v_id and not x.revoked;
    insert into nidaa.certificates (number, user_id, name, title, community, campaigns, people) values ('N-' || nidaa.rid(12), v_id, a.nickname, 'سفير نداء', coalesce((select g1.name from nidaa.members q join nidaa.communities g1 on g1.id = q.community_id where q.user_id = v_id and g1.status = 'approved' order by q.role = 'lead' desc, q.joined_at limit 1), ''), (r ->> 'campaigns')::int, (r ->> 'arrivals')::int) returning number into v_text;
    return public.nidaa_api(p_key, 'certificate', jsonb_build_object('number', v_text));
  elsif p_action = 'communities' then
    v_text := replace(replace(replace(nidaa.txt(p, 'q', 60), '\', ''), '%', ''), '_', '');
    select jsonb_build_object('ok', true, 'items', coalesce(jsonb_agg(q.j order by (q.j ->> 'points')::int desc, q.j ->> 'name'), '[]')) into r from (
      select nidaa.community(x, u.user_id) j from nidaa.communities x where (x.status = 'approved' or (x.leader_id = u.user_id and x.status = 'pending'))
        and (v_text = '' or x.name ilike '%' || v_text || '%' or x.university ilike '%' || v_text || '%') and (coalesce(p ->> 'category', '') in ('', x.category))
      order by (nidaa.community(x, null) ->> 'points')::int desc limit 100) q;
    return r;
  end if;

  if u.user_id is null then return nidaa.no('سجّل الأول'); end if;
  if p_action = 'nearby' then
    update nidaa.users x set seen_at = now() where x.user_id = v_id;
    return nidaa.me_and_people(u, coalesce(nidaa.num(p, 'radius_km', 1, 50), 15));
  elsif p_action = 'community_create' then
    if nidaa.personal(p ->> 'name') or nidaa.personal(p ->> 'university') then return nidaa.no('من غير أرقام طويلة أو إيميل'); end if;
    if length(nidaa.txt(p, 'name', 60)) < 3 then return nidaa.no('اكتب اسم الكوميونيتي'); end if;
    if length(nidaa.txt(p, 'university', 80)) < 2 then return nidaa.no('اكتب الجامعة'); end if;
    if coalesce(p ->> 'category', '') not in ('صيدلة', 'طب', 'تمريض', 'هندسة', 'اتحاد طلبة', 'متطوعين', 'عام') then return nidaa.no('اختار التصنيف'); end if;
    v_lat := round(nidaa.num(p, 'lat', 21.5, 32), 2); v_lon := round(nidaa.num(p, 'lon', 24.5, 37.5), 2);
    if v_lat is null or v_lon is null then return nidaa.no('الموقع مش واضح أو بره مصر'); end if;
    if exists (select 1 from nidaa.communities x where x.leader_id = v_id and x.status = 'pending') then return nidaa.no('عندك كوميونيتي مستني المراجعة'); end if;
    if (select count(*) from nidaa.members x where x.user_id = v_id) >= 10 then return nidaa.no('وصلت لأقصى عدد كوميونيتيز'); end if;
    if (select count(*) from nidaa.communities) >= 500 then return nidaa.no('التجربة وصلت للحد الأقصى'); end if;
    if exists (select 1 from nidaa.communities x where x.name = nidaa.txt(p, 'name', 60) and x.university = nidaa.txt(p, 'university', 80) and x.status <> 'rejected') then return nidaa.no('الكوميونيتي ده موجود'); end if;
    insert into nidaa.communities (id, name, university, category, lat, lon, leader_id, example) values (nidaa.rid(8), nidaa.txt(p, 'name', 60), nidaa.txt(p, 'university', 80), p ->> 'category', v_lat, v_lon, v_id, p_demo) returning * into g;
    insert into nidaa.members (community_id, user_id, ref, role) values (g.id, v_id, nidaa.rid(10), 'lead');
    return jsonb_build_object('ok', true, 'community', nidaa.community(g, v_id));
  elsif p_action in ('join', 'leave') then
    select * into g from nidaa.communities x where x.id = p ->> 'community' and x.status = 'approved';
    if not found then return nidaa.no('الكوميونيتي مش موجود'); end if;
    if p_action = 'join' then
      if not exists (select 1 from nidaa.members x where x.community_id = g.id and x.user_id = v_id) and (select count(*) from nidaa.members x where x.user_id = v_id) >= 10 then return nidaa.no('وصلت لأقصى عدد كوميونيتيز'); end if;
      insert into nidaa.members (community_id, user_id, ref) values (g.id, v_id, nidaa.rid(10)) on conflict (community_id, user_id) do nothing;
    else
      if g.leader_id = v_id then return nidaa.no('سلّم القيادة لحد الأول'); end if;
      delete from nidaa.members x where x.community_id = g.id and x.user_id = v_id;
    end if;
    return jsonb_build_object('ok', true, 'members', (select count(*) from nidaa.members x where x.community_id = g.id), 'joined', p_action = 'join');
  else -- community_mine و community_role
    select x.* into m from nidaa.members x join nidaa.communities w on w.id = x.community_id where x.user_id = v_id and w.status <> 'rejected' and (coalesce(p ->> 'community', '') in ('', x.community_id)) order by x.role = 'lead' desc, x.joined_at limit 1;
    if not found then return case when p_action = 'community_mine' then '{"ok":true,"community":null}'::jsonb else nidaa.no('الكوميونيتي مش موجود') end; end if;
    if p_action = 'community_role' then
      if m.role <> 'lead' then return nidaa.no('القائد بس اللي يغيّر الأدوار'); end if;
      if coalesce(p ->> 'role', '') not in ('member', 'organizer', 'lead') or not exists (select 1 from nidaa.members x where x.community_id = m.community_id and x.ref = p ->> 'ref' and x.user_id <> v_id) then return nidaa.no('الطلب غير صحيح'); end if;
      update nidaa.members x set role = p ->> 'role' where x.community_id = m.community_id and x.ref = p ->> 'ref' returning x.user_id into v_text;
      if p ->> 'role' = 'lead' then
        update nidaa.members x set role = 'organizer' where x.community_id = m.community_id and x.user_id = v_id returning * into m;
        update nidaa.communities x set leader_id = v_text where x.id = m.community_id;
      end if;
    end if;
    select * into g from nidaa.communities x where x.id = m.community_id;
    return jsonb_build_object('ok', true, 'community', nidaa.community(g, v_id), 'my_role', m.role,
      -- أسماء الأعضاء للقائد بس
      'members', case when m.role = 'lead' then (select jsonb_agg(jsonb_build_object('ref', q.ref, 'name', q.nickname, 'photo_key', case when q.visible then q.photo_key else '' end, 'role', q.role, 'points', q.pts) order by q.pts desc, q.joined_at)
        from (select x.ref, x.role, x.joined_at, w.nickname, w.visible, w.photo_key, nidaa.total(nidaa.points(w)) pts from nidaa.members x join nidaa.users w on w.user_id = x.user_id where x.community_id = g.id order by x.joined_at limit 200) q) else '[]'::jsonb end,
      'campaigns', (select coalesce(jsonb_agg(jsonb_build_object('name', x.name, 'at', nidaa.iso(x.started_at), 'status', x.status, 'arrivals', (select count(*) from nidaa.checkins k where k.campaign_id = x.campaign_id)) order by x.started_at desc), '[]') from nidaa.campaigns x where x.community_id = g.id));
  end if;
end $fn$;
revoke all on function public.nidaa_api(text, text, jsonb, boolean) from public, authenticated;
grant execute on function public.nidaa_api(text, text, jsonb, boolean) to anon;
revoke all on all functions in schema nidaa from public, anon, authenticated;
