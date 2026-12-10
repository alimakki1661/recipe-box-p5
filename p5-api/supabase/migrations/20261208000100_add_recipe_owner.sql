-- Project 5: give every recipe an owner.
-- Run this in the Supabase SQL Editor after the Project 4 migration.

-- Add the column first, nullable, so existing rows survive the statement.
alter table public.recipes
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

-- The demo rows from Project 4 belong to nobody and cannot satisfy a
-- NOT NULL owner, so remove them before adding the constraint.
delete from public.recipes where user_id is null;

alter table public.recipes
  alter column user_id set not null;

-- Every list query filters by owner, so index that column.
create index if not exists recipes_user_id_idx on public.recipes (user_id);

-- Unchanged from Project 4: the table stays closed to anon and
-- authenticated, and only the server's secret key may touch it.
alter table public.recipes enable row level security;
revoke all on table public.recipes from public, anon, authenticated;
grant select, insert, update, delete on table public.recipes to service_role;
