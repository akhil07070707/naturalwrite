-- NaturalWrite Supabase Schema for Writing History
-- Run this in your Supabase SQL Editor

create table if not exists public.writing_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  original_text text not null,
  revised_text text not null,
  mode text not null,
  meaning_status text,
  created_at timestamptz not null default now()
);

alter table public.writing_history enable row level security;

create policy "Users can view their own writing history"
  on public.writing_history
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own writing history"
  on public.writing_history
  for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own writing history"
  on public.writing_history
  for delete
  using (auth.uid() = user_id);

create index if not exists idx_writing_history_user_created
  on public.writing_history (user_id, created_at desc);
