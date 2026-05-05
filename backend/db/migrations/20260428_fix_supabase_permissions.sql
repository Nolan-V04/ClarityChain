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

grant usage on schema public to anon, authenticated;
grant select on table public.funds to anon, authenticated;
grant update on table public.funds to anon, authenticated;

grant select, insert, update on table public.requests to anon, authenticated;
grant select, insert on table public.request_votes to anon, authenticated;

grant select, insert, update on table public.profiles to anon, authenticated;
grant select, insert, update on table public.donations to anon, authenticated;
grant insert on table public.transactions to anon, authenticated;

ALTER TABLE public.funds ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS funds_public_select ON public.funds;
CREATE POLICY funds_public_select
  ON public.funds FOR SELECT USING (true);

DROP POLICY IF EXISTS funds_backend_update_all ON public.funds;
CREATE POLICY funds_backend_update_all
  ON public.funds FOR UPDATE USING (true) WITH CHECK (true);

alter table public.profiles enable row level security;
alter table public.requests enable row level security;
alter table public.request_votes enable row level security;
alter table public.donations enable row level security;
alter table public.transactions enable row level security;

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

drop policy if exists donations_public_select on public.donations;
create policy donations_public_select
  on public.donations
  for select
  using (true);

drop policy if exists donations_backend_insert_all on public.donations;
create policy donations_backend_insert_all
  on public.donations
  for insert
  with check (true);

drop policy if exists donations_backend_update_all on public.donations;
create policy donations_backend_update_all
  on public.donations
  for update
  using (true)
  with check (true);

drop policy if exists transactions_backend_insert_all on public.transactions;
create policy transactions_backend_insert_all
  on public.transactions
  for insert
  with check (true);

commit;