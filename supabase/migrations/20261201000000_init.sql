begin;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  pen_name text not null default '이름 없는 독자'
    check (char_length(btrim(pen_name)) between 1 and 30),
  created_at timestamptz not null default now()
);

create table public.poems (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);
create index poems_author_idx on public.poems (author_id, created_at desc);
create index poems_public_idx on public.poems (created_at desc) where is_public;

-- Critiques written by people.
create table public.critiques (
  id uuid primary key default gen_random_uuid(),
  poem_id uuid not null references public.poems (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 10 and 3000),
  created_at timestamptz not null default now()
);
create index critiques_poem_idx on public.critiques (poem_id, created_at);
create index critiques_author_idx on public.critiques (author_id);

-- One AI critique per poem. Only the server writes here, so it cannot be forged.
create table public.ai_critiques (
  poem_id uuid primary key references public.poems (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  body text,
  model text,
  started_at timestamptz not null default now(),
  check (status <> 'done' or body is not null)
);

-- Usage survives poem deletion, so deleting a poem does not reset the limit.
-- It also survives account deletion, so the service-wide limit still holds.
create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index ai_usage_created_idx on public.ai_usage (created_at);
create index ai_usage_user_idx on public.ai_usage (user_id, created_at);

-- Give each new user a profile. The email address is never copied.
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomically check the limits and reserve one AI critique (server only).
create function public.claim_ai_critique(
  p_poem_id uuid, p_user_id uuid, p_user_limit int, p_total_limit int
)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  v_row public.ai_critiques%rowtype;
  v_day timestamptz := date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
begin
  perform pg_advisory_xact_lock(hashtext('claim_ai_critique'));

  if not exists (
    select 1 from public.poems where id = p_poem_id and author_id = p_user_id
  ) then
    return 'not_found';
  end if;

  select * into v_row from public.ai_critiques where poem_id = p_poem_id;
  if v_row.status = 'done' then return 'done'; end if;
  if v_row.status = 'pending' and v_row.started_at > now() - interval '3 minutes' then
    return 'pending';
  end if;

  if (select count(*) from public.ai_usage
      where user_id = p_user_id and created_at >= v_day) >= p_user_limit then
    return 'user_limit';
  end if;
  if (select count(*) from public.ai_usage where created_at >= v_day) >= p_total_limit then
    return 'total_limit';
  end if;

  insert into public.ai_usage (user_id) values (p_user_id);
  insert into public.ai_critiques (poem_id) values (p_poem_id)
  on conflict (poem_id) do update
    set status = 'pending', body = null, model = null, started_at = now();
  return 'claimed';
end;
$$;
revoke all on function public.claim_ai_critique(uuid, uuid, int, int) from public, anon, authenticated;
grant execute on function public.claim_ai_critique(uuid, uuid, int, int) to service_role;

alter table public.profiles enable row level security;
alter table public.poems enable row level security;
alter table public.critiques enable row level security;
alter table public.ai_critiques enable row level security;
alter table public.ai_usage enable row level security;

-- Start from no access, then grant only what the app needs.
revoke all on public.profiles, public.poems, public.critiques,
  public.ai_critiques, public.ai_usage from anon, authenticated;

grant select on public.profiles, public.poems, public.critiques, public.ai_critiques
  to anon, authenticated;
grant update (pen_name) on public.profiles to authenticated;
grant insert (title, body, is_public), update (is_public), delete on public.poems to authenticated;
grant insert (poem_id, body), delete on public.critiques to authenticated;
grant select, insert, update, delete on public.profiles, public.poems, public.critiques,
  public.ai_critiques, public.ai_usage to service_role;

create policy "profiles are readable" on public.profiles
  for select to anon, authenticated using (true);
create policy "update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read public or own poems" on public.poems
  for select to anon, authenticated
  using (is_public or author_id = (select auth.uid()));
create policy "insert own poems" on public.poems
  for insert to authenticated with check (author_id = (select auth.uid()));
create policy "update own poems" on public.poems
  for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "delete own poems" on public.poems
  for delete to authenticated using (author_id = (select auth.uid()));

-- The subqueries below are themselves filtered by the poems policies.
create policy "read critiques of visible poems" on public.critiques
  for select to anon, authenticated
  using (
    author_id = (select auth.uid())
    or exists (select 1 from public.poems p where p.id = poem_id)
  );
create policy "critique others' public poems" on public.critiques
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.poems p
      where p.id = poem_id and p.is_public and p.author_id <> (select auth.uid())
    )
  );
create policy "critic or poet deletes critique" on public.critiques
  for delete to authenticated
  using (
    author_id = (select auth.uid())
    or exists (
      select 1 from public.poems p
      where p.id = poem_id and p.author_id = (select auth.uid())
    )
  );

create policy "read AI critiques of visible poems" on public.ai_critiques
  for select to anon, authenticated
  using (exists (select 1 from public.poems p where p.id = poem_id));

commit;
