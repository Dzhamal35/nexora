create table if not exists public.nexora_master_sessions (
  chat_id text primary key,
  state text not null default 'idle',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.nexora_master_sessions enable row level security;
revoke all on table public.nexora_master_sessions from anon, authenticated;
grant all on table public.nexora_master_sessions to service_role;

create table if not exists public.nexora_master_provider_leads (
  id uuid primary key default gen_random_uuid(),
  telegram_chat_id text not null,
  business_name text not null check (char_length(business_name) between 2 and 120),
  contact_name text not null check (char_length(contact_name) between 2 and 100),
  phone text not null check (char_length(phone) between 7 and 40),
  city text not null check (char_length(city) between 2 and 100),
  service_categories text[] not null default '{}',
  description text,
  consent_at timestamptz not null,
  status text not null default 'new' check (status in ('new','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.nexora_master_provider_leads enable row level security;
revoke all on table public.nexora_master_provider_leads from anon, authenticated;
grant all on table public.nexora_master_provider_leads to service_role;
