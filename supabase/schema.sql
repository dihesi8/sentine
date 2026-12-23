create table runs (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  state text not null default 'DISCOVERED' check (state in
    ('DISCOVERED','VERIFIED','DRAFTED','AWAITING_APPROVAL','SUBMITTING','SUBMITTED','REJECTED','EXPIRED')),
  draft jsonb,
  draft_hash text,
  deadline timestamptz,
  updated_at timestamptz not null default now()
);
alter table runs enable row level security;  -- server (service role) access only

-- Atomic approve: a double tap or a stale draft returns false.
create function approve_run(run_id uuid, hash text) returns boolean language sql as $$
  with u as (
    update runs set state = 'SUBMITTING', updated_at = now()
    where id = run_id and state = 'AWAITING_APPROVAL'
      and draft_hash = hash and deadline > now()
    returning 1)
  select exists (select 1 from u);
$$;

alter table runs add column if not exists trace jsonb;
grant select, insert, update on public.runs to service_role;
grant execute on function public.approve_run(uuid, text) to service_role;
