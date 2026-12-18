-- Social features for the recipe sharing app.
-- Run this AFTER schema.sql in the Supabase SQL Editor.
-- Safe to run on a database that already executed schema.sql.

-- ---------------------------------------------------------------------------
-- Recipes: author name + cached counters
-- ---------------------------------------------------------------------------
alter table public.recipes add column if not exists author_name text;
alter table public.recipes add column if not exists like_count integer not null default 0;
alter table public.recipes add column if not exists comment_count integer not null default 0;

-- ---------------------------------------------------------------------------
-- Reviews (one review per user per recipe)
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  rating integer not null check (rating between 1 and 5),
  body text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (recipe_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Likes
-- ---------------------------------------------------------------------------
create table if not exists public.recipe_likes (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (recipe_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Comments
-- ---------------------------------------------------------------------------
create table if not exists public.recipe_comments (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists reviews_recipe_idx on public.reviews(recipe_id);
create index if not exists recipe_likes_recipe_idx on public.recipe_likes(recipe_id);
create index if not exists recipe_comments_recipe_idx on public.recipe_comments(recipe_id);

alter table public.reviews enable row level security;
alter table public.recipe_likes enable row level security;
alter table public.recipe_comments enable row level security;

grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
grant select on public.recipe_likes to anon, authenticated;
grant insert, delete on public.recipe_likes to authenticated;
grant select on public.recipe_comments to anon, authenticated;
grant insert, delete on public.recipe_comments to authenticated;

-- Reviews: everyone can read, users manage only their own review.
drop policy if exists "reviews are public" on public.reviews;
create policy "reviews are public"
on public.reviews for select
using (true);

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

drop policy if exists "users delete their own review" on public.reviews;
create policy "users delete their own review"
on public.reviews for delete
to authenticated
using (auth.uid() = user_id);

-- Likes: public counts, users manage only their own like.
drop policy if exists "likes are public" on public.recipe_likes;
create policy "likes are public"
on public.recipe_likes for select
using (true);

drop policy if exists "users insert their own like" on public.recipe_likes;
create policy "users insert their own like"
on public.recipe_likes for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "users delete their own like" on public.recipe_likes;
create policy "users delete their own like"
on public.recipe_likes for delete
to authenticated
using (auth.uid() = user_id);

-- Comments: everyone can read, users manage only their own comment.
drop policy if exists "comments are public" on public.recipe_comments;
create policy "comments are public"
on public.recipe_comments for select
using (true);

drop policy if exists "users insert their own comment" on public.recipe_comments;
create policy "users insert their own comment"
on public.recipe_comments for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "users delete their own comment" on public.recipe_comments;
create policy "users delete their own comment"
on public.recipe_comments for delete
to authenticated
using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Keep cached counters in sync
-- ---------------------------------------------------------------------------
create or replace function public.sync_recipe_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_id uuid;
begin
  if tg_op = 'DELETE' then
    target_id := old.recipe_id;
  else
    target_id := new.recipe_id;
  end if;

  update public.recipes r
  set
    rating_count = (select count(*) from public.reviews where recipe_id = target_id),
    rating_average = coalesce(
      (select round(avg(rating)::numeric, 2) from public.reviews where recipe_id = target_id),
      0
    )
  where r.id = target_id;

  return null;
end;
$$;

drop trigger if exists reviews_sync_rating on public.reviews;
create trigger reviews_sync_rating
after insert or update or delete on public.reviews
for each row execute function public.sync_recipe_rating();

create or replace function public.sync_recipe_like_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_id uuid;
begin
  if tg_op = 'DELETE' then
    target_id := old.recipe_id;
  else
    target_id := new.recipe_id;
  end if;

  update public.recipes r
  set like_count = (select count(*) from public.recipe_likes where recipe_id = target_id)
  where r.id = target_id;

  return null;
end;
$$;

drop trigger if exists likes_sync_count on public.recipe_likes;
create trigger likes_sync_count
after insert or delete on public.recipe_likes
for each row execute function public.sync_recipe_like_count();

create or replace function public.sync_recipe_comment_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_id uuid;
begin
  if tg_op = 'DELETE' then
    target_id := old.recipe_id;
  else
    target_id := new.recipe_id;
  end if;

  update public.recipes r
  set comment_count = (select count(*) from public.recipe_comments where recipe_id = target_id)
  where r.id = target_id;

  return null;
end;
$$;

drop trigger if exists comments_sync_count on public.recipe_comments;
create trigger comments_sync_count
after insert or delete on public.recipe_comments
for each row execute function public.sync_recipe_comment_count();
