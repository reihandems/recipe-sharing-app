-- Repair script.
-- Run this in the Supabase SQL Editor if the app reports errors such as
-- "permission denied for table saved_recipes" or recipes are not readable.
-- Safe to run multiple times.

grant usage on schema public to anon, authenticated;

grant select on public.recipes to anon, authenticated;
grant insert, update, delete on public.recipes to authenticated;

grant select, insert, delete on public.saved_recipes to authenticated;

alter table public.recipes enable row level security;
alter table public.saved_recipes enable row level security;

drop policy if exists "recipes are public" on public.recipes;
create policy "recipes are public"
on public.recipes for select
using (true);

drop policy if exists "users insert their own recipes" on public.recipes;
create policy "users insert their own recipes"
on public.recipes for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "users update their own recipes" on public.recipes;
create policy "users update their own recipes"
on public.recipes for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "users delete their own recipes" on public.recipes;
create policy "users delete their own recipes"
on public.recipes for delete
to authenticated
using (auth.uid() = user_id);

drop policy if exists "users read their saved recipes" on public.saved_recipes;
create policy "users read their saved recipes"
on public.saved_recipes for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "users save recipes" on public.saved_recipes;
create policy "users save recipes"
on public.saved_recipes for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "users remove saved recipes" on public.saved_recipes;
create policy "users remove saved recipes"
on public.saved_recipes for delete
to authenticated
using (auth.uid() = user_id);

-- The social tables only exist after social.sql has been executed.
do $$
begin
  if to_regclass('public.reviews') is not null then
    execute 'grant select on public.reviews to anon, authenticated';
    execute 'grant insert, update, delete on public.reviews to authenticated';
  end if;

  if to_regclass('public.recipe_likes') is not null then
    execute 'grant select on public.recipe_likes to anon, authenticated';
    execute 'grant insert, delete on public.recipe_likes to authenticated';
  end if;

  if to_regclass('public.recipe_comments') is not null then
    execute 'grant select on public.recipe_comments to anon, authenticated';
    execute 'grant insert, delete on public.recipe_comments to authenticated';
  end if;
end
$$;

select
  has_table_privilege('authenticated', 'public.recipes', 'select') as authenticated_can_read_recipes,
  has_table_privilege('authenticated', 'public.recipes', 'insert') as authenticated_can_create_recipes,
  has_table_privilege('authenticated', 'public.saved_recipes', 'select') as authenticated_can_read_saved_recipes,
  has_table_privilege('authenticated', 'public.saved_recipes', 'insert') as authenticated_can_save_recipes;
