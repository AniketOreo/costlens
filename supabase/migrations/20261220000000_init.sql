-- Initial schema. Explained in docs/data-model.md.
--
-- Access model: only the Next.js server talks to this database, using the
-- Supabase secret key (role service_role). The browser never does. RLS is on
-- with no policies, so anon and authenticated can read nothing even if a
-- grant is added by mistake.

-- ---------------------------------------------------------------- tables

create table public.reports (
  id                     uuid primary key default gen_random_uuid(),
  public_id              text not null unique check (public_id ~ '^[A-Za-z0-9_-]{16}$'),
  idempotency_key        uuid not null unique,
  input                  jsonb not null check (jsonb_typeof(input -> 'lines') = 'array'),
  result                 jsonb not null check (jsonb_typeof(result) = 'object'),
  engine_version         text not null,
  catalog_version        text not null,
  model_ids              text[] not null,
  current_monthly_usd    numeric(14, 4) not null check (current_monthly_usd >= 0),
  optimised_monthly_usd  numeric(14, 4) not null check (optimised_monthly_usd >= 0),
  monthly_savings_usd    numeric(14, 4) generated always as (current_monthly_usd - optimised_monthly_usd) stored,
  created_at             timestamptz not null default now(),
  check (optimised_monthly_usd <= current_monthly_usd)
);
comment on table public.reports is
  'Immutable public snapshot. Must never hold email, company name or free text from the visitor.';

create table public.leads (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique check (email = lower(email) and length(email) between 3 and 254),
  company     text check (length(company) <= 120),
  role        text check (length(role) <= 80),
  spend_band  text check (spend_band in ('under_100', '100_1k', '1k_10k', '10k_50k', 'over_50k')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.lead_reports (
  lead_id     uuid not null references public.leads (id) on delete cascade,
  report_id   uuid not null references public.reports (id) on delete cascade,
  intent      text not null check (intent in ('save', 'call', 'price_alert')),
  created_at  timestamptz not null default now(),
  primary key (lead_id, report_id, intent)
);

create table public.email_outbox (
  id                   uuid primary key default gen_random_uuid(),
  lead_id              uuid not null references public.leads (id) on delete cascade,
  report_id            uuid not null references public.reports (id) on delete cascade,
  template             text not null check (template in ('save', 'call', 'price_alert')),
  status               text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed')),
  attempts             smallint not null default 0,
  provider_message_id  text,
  last_error           text,
  created_at           timestamptz not null default now(),
  claimed_at           timestamptz,
  sent_at              timestamptz,
  unique (lead_id, report_id, template)
);

create table public.llm_calls (
  id             uuid primary key default gen_random_uuid(),
  day            date not null,
  status         text not null default 'reserved'
                 check (status in ('reserved', 'ok', 'invalid_output', 'timeout', 'error')),
  cost_usd       numeric(10, 6) not null check (cost_usd >= 0),
  input_tokens   integer,
  output_tokens  integer,
  latency_ms     integer,
  created_at     timestamptz not null default now()
);
comment on table public.llm_calls is
  'One row per LLM call. Cost and timing only: the visitor''s text is never stored.';

create table public.llm_daily_spend (
  day        date primary key,
  spend_usd  numeric(10, 6) not null default 0 check (spend_usd >= 0)
);

create table public.rate_limits (
  bucket        text not null,
  key_hash      text not null,
  window_start  timestamptz not null,
  hits          integer not null default 1,
  primary key (bucket, key_hash, window_start)
);

create table public.events (
  id          bigint generated always as identity primary key,
  name        text not null,
  report_id   uuid references public.reports (id) on delete set null,
  props       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

-- --------------------------------------------------------------- indexes
-- Primary keys and unique constraints already cover the hot lookups.

create index reports_created_at_idx      on public.reports (created_at desc);
create index reports_model_ids_idx       on public.reports using gin (model_ids);
create index lead_reports_report_idx     on public.lead_reports (report_id);
create index email_outbox_report_idx     on public.email_outbox (report_id);
create index email_outbox_unsent_idx     on public.email_outbox (created_at) where status <> 'sent';
create index email_outbox_sent_at_idx    on public.email_outbox (sent_at) where status = 'sent';
create index rate_limits_window_idx      on public.rate_limits (window_start);
create index events_name_created_at_idx  on public.events (name, created_at desc);
create index events_report_idx           on public.events (report_id) where report_id is not null;

-- ------------------------------------------------------------- functions

-- Fixed-window limiter. One atomic upsert, so parallel requests cannot slip past.
create function public.check_rate_limit(
  p_bucket text, p_key_hash text, p_limit integer, p_window_seconds integer
) returns table (allowed boolean, retry_after_seconds integer)
language plpgsql set search_path = '' as $$
declare
  v_start timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into public.rate_limits as r (bucket, key_hash, window_start)
  values (p_bucket, p_key_hash, v_start)
  on conflict (bucket, key_hash, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  return query select
    v_hits <= p_limit,
    greatest(1, ceil(extract(epoch from
      v_start + make_interval(secs => p_window_seconds) - now()))::integer);
end $$;

-- Books the worst-case cost BEFORE the LLM call. Returns null when the day's
-- cap would be exceeded, in which case the caller must not call the LLM.
create function public.reserve_llm_budget(p_worst_case_usd numeric, p_daily_cap_usd numeric)
returns uuid
language plpgsql set search_path = '' as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_id  uuid;
begin
  if p_worst_case_usd <= 0 then
    raise exception 'worst-case cost must be positive';
  end if;

  insert into public.llm_daily_spend (day) values (v_day) on conflict (day) do nothing;

  -- The row lock taken here makes concurrent reservations queue up.
  update public.llm_daily_spend
     set spend_usd = spend_usd + p_worst_case_usd
   where day = v_day and spend_usd + p_worst_case_usd <= p_daily_cap_usd;
  if not found then
    return null;
  end if;

  insert into public.llm_calls (day, cost_usd) values (v_day, p_worst_case_usd)
  returning id into v_id;
  return v_id;
end $$;

-- Replaces the reservation with the real cost. Runs at most once per call. If
-- the server dies first, the worst case stays booked, so errors overcount.
create function public.settle_llm_call(
  p_id uuid, p_status text, p_cost_usd numeric,
  p_input_tokens integer, p_output_tokens integer, p_latency_ms integer
) returns boolean
language plpgsql set search_path = '' as $$
declare
  v_reserved numeric;
  v_day      date;
begin
  select cost_usd, day into v_reserved, v_day
    from public.llm_calls where id = p_id and status = 'reserved' for update;
  if not found then
    return false;
  end if;

  update public.llm_calls
     set status = p_status, cost_usd = p_cost_usd, input_tokens = p_input_tokens,
         output_tokens = p_output_tokens, latency_ms = p_latency_ms
   where id = p_id;
  update public.llm_daily_spend
     set spend_usd = greatest(0, spend_usd - v_reserved + p_cost_usd) where day = v_day;
  return true;
end $$;

-- Lead, link and queued email commit together or not at all. Returns the
-- outbox id, or null if this exact email was already queued.
create function public.save_lead(
  p_public_id text, p_email text, p_intent text,
  p_company text default null, p_role text default null, p_spend_band text default null
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_report uuid;
  v_lead   uuid;
  v_outbox uuid;
begin
  select id into v_report from public.reports where public_id = p_public_id;
  if not found then
    raise exception 'report not found' using errcode = 'P0002';
  end if;

  -- Emails are unverified, so a repeat submission may fill blanks but must not
  -- overwrite what an earlier visitor entered.
  insert into public.leads as l (email, company, role, spend_band)
  values (lower(trim(p_email)), p_company, p_role, p_spend_band)
  on conflict (email) do update set
    company    = coalesce(l.company, excluded.company),
    role       = coalesce(l.role, excluded.role),
    spend_band = coalesce(l.spend_band, excluded.spend_band),
    updated_at = now()
  returning l.id into v_lead;

  insert into public.lead_reports (lead_id, report_id, intent)
  values (v_lead, v_report, p_intent) on conflict do nothing;

  insert into public.email_outbox (lead_id, report_id, template)
  values (v_lead, v_report, p_intent) on conflict do nothing
  returning id into v_outbox;
  return v_outbox;
end $$;

-- Hands out emails to send. SKIP LOCKED plus the 'sending' state stops two
-- workers sending the same one. Rows stuck in 'sending' are retried after 15
-- minutes. p_daily_limit keeps the app under the email provider's quota.
create function public.claim_emails(
  p_batch integer, p_daily_limit integer, p_only_id uuid default null
) returns table (
  id uuid, template text, email text, public_id text,
  current_monthly_usd numeric, optimised_monthly_usd numeric
)
language plpgsql set search_path = '' as $$
#variable_conflict use_column
declare
  v_room integer;
begin
  -- One claimer at a time, so the quota count below cannot race.
  perform pg_advisory_xact_lock(hashtext('claim_emails'));

  select p_daily_limit - count(*) into v_room
    from public.email_outbox o
   where (o.status = 'sent' and o.sent_at > now() - interval '24 hours')
      or (o.status = 'sending' and o.claimed_at > now() - interval '15 minutes');

  return query
  with picked as (
    select o.id from public.email_outbox o
     where (p_only_id is null or o.id = p_only_id)
       and o.attempts < 5
       and (o.status in ('pending', 'failed')
            or (o.status = 'sending' and o.claimed_at < now() - interval '15 minutes'))
     order by o.created_at
     limit greatest(0, least(p_batch, v_room))
     for update skip locked
  ), claimed as (
    update public.email_outbox o
       set status = 'sending', attempts = o.attempts + 1, claimed_at = now()
      from picked where o.id = picked.id
    returning o.id, o.template, o.lead_id, o.report_id
  )
  select c.id, c.template, l.email, r.public_id, r.current_monthly_usd, r.optimised_monthly_usd
    from claimed c
    join public.leads l on l.id = c.lead_id
    join public.reports r on r.id = c.report_id;
end $$;

-- Called by the daily job. Enforces the retention periods in docs/data-model.md.
create function public.purge_expired() returns void
language sql set search_path = '' as $$
  delete from public.rate_limits where window_start < now() - interval '2 days';
  delete from public.events      where created_at   < now() - interval '180 days';
  delete from public.llm_calls   where created_at   < now() - interval '90 days';
$$;

-- --------------------------------------------------------------- lockdown
-- Supabase no longer exposes new tables to its Data API without a grant, so
-- the service_role grants are required, not decoration.

alter table public.reports         enable row level security;
alter table public.leads           enable row level security;
alter table public.lead_reports    enable row level security;
alter table public.email_outbox    enable row level security;
alter table public.llm_calls       enable row level security;
alter table public.llm_daily_spend enable row level security;
alter table public.rate_limits     enable row level security;
alter table public.events          enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
