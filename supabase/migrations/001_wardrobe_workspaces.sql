-- VestIQ Supabase Schema & Row Level Security Migration
-- Stores one private JSONB wardrobe workspace row per authenticated Supabase Auth user.

create table if not exists public.wardrobe_workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  workspace jsonb not null default '{
    "items": [],
    "outfits": [],
    "collections": [],
    "user": { "name": "", "role": "Personal Wardrobe", "email": "" },
    "theme": { "mode": "linen", "accent": "sage", "dummyFace": "boy", "styleMode": "unisex" }
  }'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint wardrobe_workspaces_payload_is_object check (jsonb_typeof(workspace) = 'object')
);

comment on table public.wardrobe_workspaces is 'Per-user VestIQ wardrobe workspace (items, outfits, collections, profile, and theme settings).';

create or replace function public.set_wardrobe_workspaces_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists trg_wardrobe_workspaces_updated_at on public.wardrobe_workspaces;
create trigger trg_wardrobe_workspaces_updated_at
  before update on public.wardrobe_workspaces
  for each row
  execute function public.set_wardrobe_workspaces_updated_at();

alter table public.wardrobe_workspaces enable row level security;

revoke all on table public.wardrobe_workspaces from public;
revoke all on table public.wardrobe_workspaces from anon;
grant select, insert, update, delete on table public.wardrobe_workspaces to authenticated;

drop policy if exists "wardrobe_workspaces_select_own" on public.wardrobe_workspaces;
create policy "wardrobe_workspaces_select_own"
  on public.wardrobe_workspaces
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "wardrobe_workspaces_insert_own" on public.wardrobe_workspaces;
create policy "wardrobe_workspaces_insert_own"
  on public.wardrobe_workspaces
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "wardrobe_workspaces_update_own" on public.wardrobe_workspaces;
create policy "wardrobe_workspaces_update_own"
  on public.wardrobe_workspaces
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "wardrobe_workspaces_delete_own" on public.wardrobe_workspaces;
create policy "wardrobe_workspaces_delete_own"
  on public.wardrobe_workspaces
  for delete
  to authenticated
  using (auth.uid() = user_id);
