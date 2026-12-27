-- NEXORA Business MVP: tenant-scoped schema with row-level security.
create extension if not exists pgcrypto;
create table if not exists public.workspaces (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 2 and 120),
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now()
);
create table if not exists public.workspace_members (
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'owner' check (role in ('owner','staff')),
 created_at timestamptz not null default now(),
 primary key (workspace_id,user_id)
);
create table if not exists public.services (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null check (char_length(name) between 1 and 120),
 duration_minutes integer not null default 30 check (duration_minutes between 5 and 600),
 price numeric(10,2) check (price is null or price >= 0),
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.enquiries (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 client_name text not null check (char_length(client_name) between 1 and 120),
 client_contact text,
 service_id uuid references public.services(id) on delete set null,
 requested_at timestamptz,
 status text not null default 'new' check (status in ('new','contacted','booked','closed')),
 notes text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.appointments (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 enquiry_id uuid references public.enquiries(id) on delete set null,
 service_id uuid references public.services(id) on delete set null,
 client_name text not null,
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 status text not null default 'confirmed' check (status in ('confirmed','completed','cancelled','no_show')),
 notes text,
 created_at timestamptz not null default now(),
 check (ends_at > starts_at)
);
create index if not exists enquiries_workspace_created_idx on public.enquiries(workspace_id,created_at desc);
create index if not exists appointments_workspace_starts_idx on public.appointments(workspace_id,starts_at);
create index if not exists services_workspace_idx on public.services(workspace_id);
create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists (select 1 from public.workspace_members wm where wm.workspace_id = target_workspace and wm.user_id = (select auth.uid()));
$$;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.services enable row level security;
alter table public.enquiries enable row level security;
alter table public.appointments enable row level security;
create policy "members can view their workspaces" on public.workspaces for select to authenticated using (public.is_workspace_member(id));
create policy "users can create own workspace" on public.workspaces for insert to authenticated with check (created_by = (select auth.uid()));
create policy "owners update workspace" on public.workspaces for update to authenticated using (exists(select 1 from public.workspace_members wm where wm.workspace_id=id and wm.user_id=(select auth.uid()) and wm.role='owner')) with check (exists(select 1 from public.workspace_members wm where wm.workspace_id=id and wm.user_id=(select auth.uid()) and wm.role='owner'));
create policy "members view membership" on public.workspace_members for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "creator becomes owner" on public.workspace_members for insert to authenticated with check (user_id=(select auth.uid()) and role='owner' and exists(select 1 from public.workspaces w where w.id=workspace_id and w.created_by=(select auth.uid())));
create policy "owners manage membership" on public.workspace_members for all to authenticated using (exists(select 1 from public.workspace_members own where own.workspace_id=workspace_id and own.user_id=(select auth.uid()) and own.role='owner')) with check (exists(select 1 from public.workspace_members own where own.workspace_id=workspace_id and own.user_id=(select auth.uid()) and own.role='owner'));
create policy "members manage services" on public.services for all to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members manage enquiries" on public.enquiries for all to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members manage appointments" on public.appointments for all to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
grant usage on schema public to authenticated;
grant select,insert,update on public.workspaces to authenticated;
grant select,insert,update,delete on public.workspace_members,public.services,public.enquiries,public.appointments to authenticated;