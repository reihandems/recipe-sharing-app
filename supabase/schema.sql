create extension if not exists pgcrypto;

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  image_url text,
  prep_time integer check (prep_time >= 0),
  cook_time integer check (cook_time >= 0),
  servings integer check (servings > 0),
  category text,
  difficulty text check (difficulty in ('Easy', 'Medium', 'Hard')),
  ingredients text[] not null default '{}',
  instructions text[] not null default '{}',
  rating_average numeric(3,2) not null default 0,
  rating_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, recipe_id)
);

create index if not exists recipes_category_idx on public.recipes(category);
create index if not exists recipes_title_idx on public.recipes using gin (to_tsvector('english', title));
create index if not exists saved_recipes_user_idx on public.saved_recipes(user_id);

alter table public.recipes enable row level security;
alter table public.saved_recipes enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.recipes to anon, authenticated;
grant insert, update, delete on public.recipes to authenticated;
grant select, insert, delete on public.saved_recipes to authenticated;

create policy "recipes are public"
on public.recipes for select
using (true);

create policy "users insert their own recipes"
on public.recipes for insert
to authenticated
with check (auth.uid() = user_id);

create policy "users update their own recipes"
on public.recipes for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "users delete their own recipes"
on public.recipes for delete
to authenticated
using (auth.uid() = user_id);

create policy "users read their saved recipes"
on public.saved_recipes for select
to authenticated
using (auth.uid() = user_id);

create policy "users save recipes"
on public.saved_recipes for insert
to authenticated
with check (auth.uid() = user_id);

create policy "users remove saved recipes"
on public.saved_recipes for delete
to authenticated
using (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('recipe-images', 'recipe-images', true)
on conflict (id) do update set public = true;

create policy "recipe images are public"
on storage.objects for select
using (bucket_id = 'recipe-images');

create policy "authenticated users upload recipe images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'recipe-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);
