-- =============================================================
-- กินได้มั้ย? (KinDaiMai) — Supabase Database Schema & RLS
-- Run this entire script once in: Supabase Dashboard -> SQL Editor
-- =============================================================

create table if not exists public.user_budget_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Keep updated_at fresh automatically on every update
create or replace function public.set_user_budget_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_budget_states_updated_at on public.user_budget_states;
create trigger trg_user_budget_states_updated_at
  before update on public.user_budget_states
  for each row
  execute function public.set_user_budget_updated_at();

-- Enable Row Level Security (each user can ONLY access their own row)
alter table public.user_budget_states enable row level security;

drop policy if exists "Users can read own budget state" on public.user_budget_states;
create policy "Users can read own budget state"
  on public.user_budget_states
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own budget state" on public.user_budget_states;
create policy "Users can insert own budget state"
  on public.user_budget_states
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own budget state" on public.user_budget_states;
create policy "Users can update own budget state"
  on public.user_budget_states
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own budget state" on public.user_budget_states;
create policy "Users can delete own budget state"
  on public.user_budget_states
  for delete
  using (auth.uid() = user_id);
