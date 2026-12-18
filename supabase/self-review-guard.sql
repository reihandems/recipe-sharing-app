-- Users can like their own recipes, but they cannot review them.
-- Run this once in the Supabase SQL Editor after social.sql.
-- Safe to run multiple times.

drop policy if exists "users insert their own review" on public.reviews;
create policy "users insert their own review"
on public.reviews for insert
to authenticated
with check (
  auth.uid() = user_id
  and not exists (
    select 1 from public.recipes r
    where r.id = recipe_id and r.user_id = auth.uid()
  )
);

drop policy if exists "users update their own review" on public.reviews;
create policy "users update their own review"
on public.reviews for update
to authenticated
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and not exists (
    select 1 from public.recipes r
    where r.id = recipe_id and r.user_id = auth.uid()
  )
);
