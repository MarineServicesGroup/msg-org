-- Run this in the Supabase SQL Editor to set up the database

create table if not exists config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);

-- Allow public read/write (fine for an internal tool behind a private URL)
alter table config enable row level security;

create policy "Allow all" on config
  for all
  using (true)
  with check (true);
