-- Unsent 2027 — PostgreSQL Schema & Row-Level Security
create extension if not exists pgcrypto;

-- 1. Published unsent texts
create table if not exists public.unsent_texts (
  id uuid primary key default gen_random_uuid(),
  client_id text unique not null,
  recipient text not null check (char_length(recipient) between 1 and 40),
  body text not null check (char_length(body) between 3 and 220),
  city text not null default 'Somewhere Awake' check (char_length(city) <= 32),
  tag text not null default 'confession' check (
    tag in ('confession', 'family', 'heartbreak', 'career', 'chaos', 'midnight')
  ),
  likes integer not null default 0 check (likes >= 0),
  dislikes integer not null default 0 check (dislikes >= 0),
  created_at timestamptz not null default now()
);

-- 2. AI-generated Midnight Pulse cards
create table if not exists public.pulse_cards (
  id uuid primary key default gen_random_uuid(),
  headline text not null,
  summary text not null,
  mood_breakdown jsonb not null check (jsonb_typeof(mood_breakdown) = 'array'),
  batch_size integer not null default 0 check (batch_size >= 0),
  created_at timestamptz not null default now()
);

-- 3. Private moderation audit log (no public SELECT policy)
create table if not exists public.moderation_audit (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  risk_tier text not null check (risk_tier in ('CLEAN', 'FLAGGED')),
  flag_reasons text[] not null default '{}',
  decision text not null check (decision in ('APPROVED', 'DISCARDED')),
  ai_reason text,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_unsent_texts_created_at
  on public.unsent_texts (created_at desc);

create index if not exists idx_unsent_texts_tag_created_at
  on public.unsent_texts (tag, created_at desc);

create index if not exists idx_pulse_cards_created_at
  on public.pulse_cards (created_at desc);

-- Enable RLS on all 3 tables
alter table public.unsent_texts enable row level security;
alter table public.pulse_cards enable row level security;
alter table public.moderation_audit enable row level security;

-- Least-privilege table grants: anon SELECT only on unsent_texts and pulse_cards
revoke all on public.unsent_texts from anon, authenticated;
revoke all on public.pulse_cards from anon, authenticated;
revoke all on public.moderation_audit from anon, authenticated;

grant select on public.unsent_texts to anon;
grant select on public.pulse_cards to anon;

-- Policies (all writes happen exclusively via server routes using SUPABASE_SERVICE_ROLE_KEY)
drop policy if exists "Allow anon read on unsent_texts" on public.unsent_texts;
create policy "Allow anon read on unsent_texts"
  on public.unsent_texts
  for select
  to anon
  using (true);

drop policy if exists "Allow anon read on pulse_cards" on public.pulse_cards;
create policy "Allow anon read on pulse_cards"
  on public.pulse_cards
  for select
  to anon
  using (true);

-- Atomic server-only batch reaction increment (zero race conditions, floored at 0)
create or replace function public.increment_text_reactions(
  p_text_id uuid,
  p_like_delta integer,
  p_dislike_delta integer
)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.unsent_texts
  set
    likes = greatest(0, likes + p_like_delta),
    dislikes = greatest(0, dislikes + p_dislike_delta)
  where id = p_text_id;
$$;

revoke execute on function public.increment_text_reactions(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.increment_text_reactions(uuid, integer, integer) to service_role;
