-- Demo data so Home/Discover are not empty after switching to Supabase.
-- Run AFTER schema.sql and social.sql.
-- Recipes need an owner (recipes.user_id references auth.users), so this script
-- attaches the samples to the oldest signed-up user. Sign up in the app first.
-- Safe to re-run: it refreshes the demo images and only inserts the sample
-- recipes when they are missing.
--
-- Sample photos come from Unsplash (https://unsplash.com/license).

do $$
declare
  owner_id uuid;
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'recipes' and column_name = 'author_name'
  ) then
    raise exception 'Run supabase/social.sql first, then run this seed again.';
  end if;

  -- Keep demo images in sync even when the sample recipes already exist.
  update public.recipes
  set image_url = 'https://images.unsplash.com/photo-1779094543933-1531a4a286f8?auto=format&fit=crop&w=1200&q=80'
  where title = 'Scrambled Egg' and author_name = 'Gordon Ramsay';

  update public.recipes
  set image_url = 'https://images.unsplash.com/photo-1528736235302-52922df5c122?auto=format&fit=crop&w=1200&q=80'
  where title = 'Grilled Cheese Sandwich' and author_name = 'Alain Ducasse';

  update public.recipes
  set image_url = 'https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=1200&q=80'
  where title = 'Pasta with Garlic and Olive Oil' and author_name = 'Yannick Alléno';

  update public.recipes
  set image_url = 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=1200&q=80'
  where title = 'Nasi Goreng Rendang' and author_name = 'William Wongso';

  update public.recipes
  set image_url = 'https://images.unsplash.com/photo-1677029969063-23ecbb98d0af?auto=format&fit=crop&w=1200&q=80'
  where title = 'Coto Makassar' and author_name = 'Arnold Poernomo';

  update public.recipes
  set image_url = 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=1200&q=80'
  where title = 'Ayam Betutu' and author_name = 'Juna Rorimpandey';

  select id into owner_id from auth.users order by created_at asc limit 1;

  if owner_id is null then
    raise notice 'No user found in auth.users. Sign up in the app, then run this seed again.';
  elsif exists (
    select 1 from public.recipes
    where user_id = owner_id
      and title in (
        'Scrambled Egg',
        'Grilled Cheese Sandwich',
        'Pasta with Garlic and Olive Oil',
        'Nasi Goreng Rendang',
        'Coto Makassar',
        'Ayam Betutu'
      )
  ) then
    raise notice 'Sample recipes already exist; demo images refreshed.';
  else
    insert into public.recipes (
      user_id, author_name, title, description, image_url, prep_time, cook_time, servings,
      category, difficulty, ingredients, instructions,
      rating_average, rating_count, like_count, comment_count
    ) values
    (
      owner_id, 'Gordon Ramsay', 'Scrambled Egg',
      'Soft, creamy scrambled eggs with butter and chives. A breakfast classic ready in minutes.',
      'https://images.unsplash.com/photo-1779094543933-1531a4a286f8?auto=format&fit=crop&w=1200&q=80',
      5, 5, 2, 'Breakfast, Western', 'Easy',
      array['Eggs (4 pcs)', 'Butter (2 tbsp)', 'Chives, chopped (1 tbsp)', 'Salt (1 pinch)', 'Black pepper (1 pinch)'],
      array[
        'Crack the eggs into a bowl and whisk until smooth.',
        'Melt the butter in a non-stick pan over low heat.',
        'Pour in the eggs and stir slowly with a spatula.',
        'Remove from heat while still creamy, season, and top with chives.'
      ],
      4.9, 1240, 320, 48
    ),
    (
      owner_id, 'Alain Ducasse', 'Grilled Cheese Sandwich',
      'Crispy golden bread with melted cheese and a touch of butter.',
      'https://images.unsplash.com/photo-1528736235302-52922df5c122?auto=format&fit=crop&w=1200&q=80',
      5, 10, 1, 'Breakfast, Western', 'Easy',
      array['Bread (2 slices)', 'Cheddar cheese (80 g)', 'Butter (1 tbsp)', 'Dijon mustard (1 tsp)'],
      array[
        'Spread mustard on one slice of bread and layer the cheese.',
        'Close the sandwich and butter the outside.',
        'Grill on a pan over medium heat until golden on both sides.',
        'Slice and serve while the cheese is still melted.'
      ],
      4.8, 980, 210, 31
    ),
    (
      owner_id, 'Yannick Alléno', 'Pasta with Garlic and Olive Oil',
      'A simple aglio e olio pasta with garlic, chili, and good olive oil.',
      'https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=1200&q=80',
      10, 15, 2, 'Lunch, Italian', 'Easy',
      array['Spaghetti (200 g)', 'Garlic, sliced (4 cloves)', 'Olive oil (4 tbsp)', 'Red chili (1 pc)', 'Parsley, chopped (2 tbsp)'],
      array[
        'Boil the spaghetti in salted water until al dente.',
        'Gently fry the garlic and chili in olive oil over low heat.',
        'Toss the drained pasta into the pan with a splash of pasta water.',
        'Finish with parsley and serve immediately.'
      ],
      4.7, 760, 180, 22
    ),
    (
      owner_id, 'William Wongso', 'Nasi Goreng Rendang',
      'Aromatic Indonesian fried rice infused with rich rendang spices.',
      'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=1200&q=80',
      15, 20, 2, 'Dinner, Indonesian, Rice', 'Medium',
      array['Cooked rice (2 cups)', 'Beef rendang, shredded (150 g)', 'Garlic, minced (3 cloves)', 'Shallot, chopped (2 pcs)', 'Sweet soy sauce (2 tbsp)', 'Egg (1 pc)'],
      array[
        'Saute garlic and shallot until fragrant.',
        'Add the shredded rendang and stir until heated through.',
        'Add the rice and sweet soy sauce, then stir-fry until evenly coated.',
        'Push the rice aside, scramble the egg, then mix everything together.',
        'Serve hot with a fried egg and crackers.'
      ],
      4.9, 2130, 540, 96
    ),
    (
      owner_id, 'Arnold Poernomo', 'Coto Makassar',
      'A rich Makassarese beef soup with peanuts, spices, and fragrant herbs.',
      'https://images.unsplash.com/photo-1677029969063-23ecbb98d0af?auto=format&fit=crop&w=1200&q=80',
      25, 90, 4, 'Lunch, Indonesian', 'Medium',
      array['Beef brisket (500 g)', 'Peanuts, roasted (100 g)', 'Lemongrass (2 stalks)', 'Shallots (6 pcs)', 'Garlic (4 cloves)', 'Coriander seeds (1 tsp)'],
      array[
        'Boil the beef with lemongrass until tender, then slice it.',
        'Blend peanuts, shallots, garlic, and coriander into a paste.',
        'Saute the paste until fragrant and add it to the beef broth.',
        'Return the sliced beef to the broth and simmer for 20 minutes.',
        'Serve with burasa or ketupat and a squeeze of lime.'
      ],
      4.8, 890, 260, 41
    ),
    (
      owner_id, 'Juna Rorimpandey', 'Ayam Betutu',
      'Balinese roasted chicken wrapped in banana leaves with a spicy betutu paste.',
      'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=1200&q=80',
      30, 120, 4, 'Dinner, Indonesian', 'Hard',
      array['Whole chicken (1 pc)', 'Shallots (8 pcs)', 'Garlic (6 cloves)', 'Red chilies (6 pcs)', 'Turmeric (2 cm)', 'Galangal (2 cm)', 'Banana leaves (for wrapping)'],
      array[
        'Grind shallots, garlic, chilies, turmeric, and galangal into a paste.',
        'Rub the chicken inside and out with the paste and let it rest for 30 minutes.',
        'Wrap the chicken in banana leaves and secure with toothpicks.',
        'Roast at 180°C for about 2 hours until cooked through.',
        'Unwrap, slice, and serve with steamed rice.'
      ],
      4.9, 1120, 410, 58
    );
  end if;
end
$$;
