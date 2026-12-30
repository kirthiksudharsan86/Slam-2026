-- Slam Book 2026 — Initial Schema & Row Level Security
--
-- DATA MODEL CHOICE (replies):
-- We store ONE ROW PER PROMPT ANSWER, linked together by a shared `submission_id` uuid.
-- If a classmate submits only their name (all textareas left blank), we store ONE row
-- with `prompt_id = NULL` and `body = NULL`.
-- Why:
--   1. Prompt filtering and search in SQL/Admin are fast and indexable.
--   2. Every answer has no character limit (`text`).
--   3. Grouping by `submission_id` renders the classic "one card per friend" layout on /book.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

-- Admin allowlist used by RLS policies.
-- After running this migration, insert Keshin's Supabase Auth email:
--   insert into public.admin_users (email) values ('keshin@example.com');
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.prompts (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  position integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.replies (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null default gen_random_uuid(),
  name text not null,
  is_anonymous boolean not null default false,
  prompt_id uuid references public.prompts (id) on delete set null,
  body text,
  created_at timestamptz not null default now(),
  ip_hash text,
  user_agent text,
  constraint replies_name_not_empty check (char_length(btrim(name)) > 0)
);

create table if not exists public.activity_logs (
  id bigserial primary key,
  event text not null,
  payload jsonb,
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now()
);

-- Indexes for filtering, search, rate limiting, and grouping
create index if not exists idx_prompts_active_position
  on public.prompts (active, position);

create index if not exists idx_replies_submission_id
  on public.replies (submission_id);

create index if not exists idx_replies_prompt_id
  on public.replies (prompt_id);

create index if not exists idx_replies_created_at
  on public.replies (created_at desc);

create index if not exists idx_activity_logs_event_ip_created
  on public.activity_logs (event, ip_hash, created_at desc);

create index if not exists idx_activity_logs_created_at
  on public.activity_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- 2. Admin helper function (reads admin_users securely)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Immutable activity logs trigger (kept permanently, never deleted/edited)
-- ---------------------------------------------------------------------------
create or replace function public.prevent_activity_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'activity_logs are append-only and cannot be modified or deleted';
end;
$$;

drop trigger if exists trg_activity_logs_immutable on public.activity_logs;
create trigger trg_activity_logs_immutable
  before update or delete on public.activity_logs
  for each row
  execute function public.prevent_activity_log_mutation();

-- ---------------------------------------------------------------------------
-- 4. Public read view (hides real names when is_anonymous = true)
-- ---------------------------------------------------------------------------
-- Exposes only safe columns: never `name` (when anonymous), `ip_hash`, or `user_agent`.
create or replace view public.public_replies
with (security_invoker = false) as
select
  r.id,
  r.submission_id,
  case
    when r.is_anonymous then 'Anonymous'
    else r.name
  end as display_name,
  r.is_anonymous,
  r.prompt_id,
  r.body,
  r.created_at
from public.replies r;

revoke all on public.public_replies from public;
grant select on public.public_replies to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Row Level Security
-- ---------------------------------------------------------------------------
alter table public.admin_users enable row level security;
alter table public.prompts enable row level security;
alter table public.replies enable row level security;
alter table public.activity_logs enable row level security;

-- admin_users: no public access (service role & is_admin() security definer only)
revoke all on public.admin_users from anon, authenticated;

-- prompts: anyone can read active prompts; only admin can read all / insert / update / delete
drop policy if exists "public_read_active_prompts" on public.prompts;
create policy "public_read_active_prompts"
  on public.prompts
  for select
  to anon, authenticated
  using (active = true or public.is_admin());

drop policy if exists "admin_insert_prompts" on public.prompts;
create policy "admin_insert_prompts"
  on public.prompts
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "admin_update_prompts" on public.prompts;
create policy "admin_update_prompts"
  on public.prompts
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_delete_prompts" on public.prompts;
create policy "admin_delete_prompts"
  on public.prompts
  for delete
  to authenticated
  using (public.is_admin());

-- replies: anonymous & authenticated may INSERT; ONLY admin may SELECT real names directly
drop policy if exists "public_insert_replies" on public.replies;
create policy "public_insert_replies"
  on public.replies
  for insert
  to anon, authenticated
  with check (char_length(btrim(name)) > 0);

drop policy if exists "admin_select_replies" on public.replies;
create policy "admin_select_replies"
  on public.replies
  for select
  to authenticated
  using (public.is_admin());

-- activity_logs: ONLY admin may SELECT; anonymous users may NOT read; server writes via service role
drop policy if exists "admin_select_activity_logs" on public.activity_logs;
create policy "admin_select_activity_logs"
  on public.activity_logs
  for select
  to authenticated
  using (public.is_admin());

-- Explicitly narrow table grants
revoke select, update, delete on public.replies from anon;
revoke update, delete on public.replies from authenticated;
revoke all on public.activity_logs from anon;
revoke insert, update, delete on public.activity_logs from authenticated;
grant select on public.prompts to anon, authenticated;
grant insert on public.replies to anon, authenticated;
grant select on public.replies to authenticated;
grant insert, update, delete on public.prompts to authenticated;
grant select on public.activity_logs to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Default seed prompts (idempotent)
-- ---------------------------------------------------------------------------
insert into public.prompts (label, position, active)
select v.label, v.position, true
from (
  values
    ('One word that describes me', 1),
    ('A memory with me', 2),
    ('Something you didn''t know about me', 3),
    ('What I should do in 2027', 4),
    ('Anything else you want to say', 5)
) as v(label, position)
where not exists (select 1 from public.prompts);
