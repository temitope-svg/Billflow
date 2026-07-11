-- Promotes clients from a derived view over document_recipient into a real,
-- persistent table. Run this once, in the Supabase SQL editor.
--
-- document_recipient keeps existing as an immutable per-document snapshot
-- (so past PDFs never change), but now optionally links back to the owning
-- client via client_id.

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  address text,
  tax_id text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clients_user_id_idx on public.clients(user_id);

alter table public.clients enable row level security;

create policy "Users manage their own clients"
on public.clients for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create or replace function public.set_clients_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger clients_set_updated_at
before update on public.clients
for each row execute function public.set_clients_updated_at();

alter table public.document_recipient
  add column client_id uuid references public.clients(id) on delete set null;

create index document_recipient_client_id_idx on public.document_recipient(client_id);

-- ── Backfill ─────────────────────────────────────────────────────────────
-- Create one client per distinct (user_id, lower(trim(name))) seen in
-- existing document_recipient rows, using the most recent row's contact
-- details per group, then link those rows back to the new client.

with ranked as (
  select
    dr.id as recipient_id,
    d.user_id,
    trim(dr.name) as name,
    lower(trim(dr.name)) as name_key,
    dr.email,
    dr.phone,
    dr.address,
    dr.tax_id,
    d.created_at,
    row_number() over (
      partition by d.user_id, lower(trim(dr.name))
      order by d.created_at desc
    ) as rn
  from public.document_recipient dr
  join public.documents d on d.id = dr.document_id
  where dr.client_id is null
),
inserted as (
  insert into public.clients (user_id, name, email, phone, address, tax_id)
  select user_id, name, email, phone, address, tax_id
  from ranked
  where rn = 1
  returning id, user_id, lower(trim(name)) as name_key
)
update public.document_recipient dr
set client_id = inserted.id
from ranked, inserted
where dr.id = ranked.recipient_id
  and ranked.user_id = inserted.user_id
  and ranked.name_key = inserted.name_key;

-- Sanity check: counts should be > 0 and roughly match distinct client names.
select count(*) as clients_created from public.clients;
select count(*) as linked_recipients from public.document_recipient where client_id is not null;
select count(*) as unlinked_recipients from public.document_recipient where client_id is null;
