-- =====================================================================
-- Project 5 | Track A: Row Level Security for public.recipes
-- Supabase dashboard: SQL Editor, New query, paste ALL of this, Run.
-- Safe to run again: every policy is dropped first if it already exists.
--
-- Based on the Week 13 track-a-rls.sql, with ONE deliberate change:
-- this app's read policy is scoped to the owner, not `using (true)`.
-- Reading is PRIVATE here — each user sees only their own recipes,
-- through the API and through Supabase's data API alike. That choice is
-- recorded in the README, as the brief requires.
-- =====================================================================

-- 0. RLS stays on. With zero policies nothing was allowed except the
--    secret key; the policies below are what open specific doors.
alter table public.recipes enable row level security;

-- 1. New rows get an owner automatically: the user id inside the
--    caller's token. auth.uid() reads it. No token, no id.
alter table public.recipes
  alter column user_id set default auth.uid();

-- 2. Give privileges back to the two publishable-key roles. Grants open
--    the room; the policies below decide which rows are visible in it.
--      anon          = publishable key, nobody logged in
--      authenticated = publishable key + a logged-in user's token
--    anon gets nothing here, because reading is private in this app.
grant select, insert, update, delete on public.recipes to authenticated;

-- 3. The rules. One policy per action.
--    using      = which EXISTING rows you may touch
--    with check = what a NEW or CHANGED row is allowed to look like
--    (select auth.uid()) is just auth.uid(); the select wrapper runs it
--    once per query instead of once per row.

drop policy if exists "Anyone can read recipes" on public.recipes;
drop policy if exists "Users read their own recipes" on public.recipes;
create policy "Users read their own recipes"
  on public.recipes for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users add their own recipes" on public.recipes;
create policy "Users add their own recipes"
  on public.recipes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users edit their own recipes" on public.recipes;
create policy "Users edit their own recipes"
  on public.recipes for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own recipes" on public.recipes;
create policy "Users delete their own recipes"
  on public.recipes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4. Look at what you made: four rows, one per policy.
select policyname, cmd, roles from pg_policies where tablename = 'recipes';
