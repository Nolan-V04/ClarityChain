-- ClarityChain Supabase migration
-- Fixes live schema gaps and access permissions needed by the backend.

begin;

-- Missing columns used by auth and disbursement flows.
alter table public.profiles
  add column if not exists password_hash text;

alter table public.requests
  add column if not exists disbursed_at timestamptz;

alter table public.requests
  add column if not exists recipient_wallet text;

alter table public.requests
  add column if not exists transaction_hash text;

-- Allow the backend to read public funds with the anon key during development.
grant usage on schema public to anon, authenticated;
grant select on table public.funds to anon, authenticated;

-- Allow request browsing and voting flows to work through the backend anon client.
grant select, insert, update on table public.requests to anon, authenticated;
grant select, insert on table public.request_votes to anon, authenticated;

-- Allow the backend auth flow to read and write profiles with the anon key.
grant select, insert, update on table public.profiles to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.requests enable row level security;
alter table public.request_votes enable row level security;

drop policy if exists profiles_backend_select_all on public.profiles;
create policy profiles_backend_select_all
  on public.profiles
  for select
  using (true);

drop policy if exists profiles_backend_insert_all on public.profiles;
create policy profiles_backend_insert_all
  on public.profiles
  for insert
  with check (true);

drop policy if exists profiles_backend_update_all on public.profiles;
create policy profiles_backend_update_all
  on public.profiles
  for update
  using (true)
  with check (true);

drop policy if exists requests_backend_select_all on public.requests;
create policy requests_backend_select_all
  on public.requests
  for select
  using (true);

drop policy if exists requests_backend_insert_all on public.requests;
create policy requests_backend_insert_all
  on public.requests
  for insert
  with check (true);

drop policy if exists requests_backend_update_all on public.requests;
create policy requests_backend_update_all
  on public.requests
  for update
  using (true)
  with check (true);

drop policy if exists request_votes_backend_select_all on public.request_votes;
create policy request_votes_backend_select_all
  on public.request_votes
  for select
  using (true);

drop policy if exists request_votes_backend_insert_all on public.request_votes;
create policy request_votes_backend_insert_all
  on public.request_votes
  for insert
  with check (true);

commit;