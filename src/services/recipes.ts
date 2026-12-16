import { getSupabase } from '@/lib/supabase';
import { Recipe, RecipeInput, RecipeSort } from '@/types/recipe';

export type FetchRecipesOptions = {
  search?: string;
  sort?: RecipeSort;
  category?: string | null;
  difficulty?: Recipe['difficulty'];
};

function currentUserName(fallback?: string | null) {
  const supabase = getSupabase();
  return supabase.auth.getUser().then(({ data: { user } }) => {
    if (!user) throw new Error('You must be signed in.');
    const fullName = (user.user_metadata?.full_name as string | undefined)?.trim();
    const emailName = user.email?.split('@')[0];
    return { user, name: fullName || emailName || fallback || 'Anonymous' };
  });
}

export async function fetchRecipes(options: FetchRecipesOptions | string = {}) {
  const opts = typeof options === 'string' ? { search: options } : options;
  let query = getSupabase().from('recipes').select('*');

  const search = opts.search?.trim();
  if (search) {
    const safe = search.replace(/[,()%]/g, ' ').replace(/\s+/g, ' ').trim();
    if (safe) {
      query = query.or(
        `title.ilike.%${safe}%,description.ilike.%${safe}%,author_name.ilike.%${safe}%`,
      );
    }
  }

  if (opts.category?.trim()) {
    query = query.ilike('category', `%${opts.category.trim()}%`);
  }

  if (opts.difficulty) {
    query = query.eq('difficulty', opts.difficulty);
  }

  switch (opts.sort) {
    case 'popular':
      query = query
        .order('rating_average', { ascending: false })
        .order('rating_count', { ascending: false });
      break;
    case 'trending':
      query = query
        .order('like_count', { ascending: false })
        .order('created_at', { ascending: false });
      break;
    default:
      query = query.order('created_at', { ascending: false });
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as Recipe[];
}

export async function fetchDailyRecipe() {
  const { data, error } = await getSupabase()
    .from('recipes')
    .select('*')
    .order('rating_average', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as Recipe | null) ?? null;
}

export async function fetchRecipe(id: string) {
  const { data, error } = await getSupabase()
    .from('recipes')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as Recipe;
}

export async function fetchMyRecipes(userId: string) {
  const { data, error } = await getSupabase()
    .from('recipes')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Recipe[];
}

export async function createRecipe(input: RecipeInput) {
  const { user, name } = await currentUserName();

  const { data, error } = await getSupabase()
    .from('recipes')
    .insert({ ...input, user_id: user.id, author_name: name })
    .select('*')
    .single();
  if (error) throw error;
  return data as Recipe;
}

export async function updateRecipe(id: string, input: Partial<RecipeInput>) {
  const { data, error } = await getSupabase()
    .from('recipes')
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data as Recipe;
}

export async function deleteRecipe(id: string) {
  const { error } = await getSupabase().from('recipes').delete().eq('id', id);
  if (error) throw error;
}

export async function toggleSavedRecipe(recipeId: string) {
  const {
    data: { user },
  } = await getSupabase().auth.getUser();
  if (!user) throw new Error('You must be signed in.');

  const { data: existing } = await getSupabase()
    .from('saved_recipes')
    .select('id')
    .eq('recipe_id', recipeId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await getSupabase()
      .from('saved_recipes')
      .delete()
      .eq('id', existing.id);
    if (error) throw error;
    return false;
  }

  const { error } = await getSupabase()
    .from('saved_recipes')
    .insert({ recipe_id: recipeId, user_id: user.id });
  if (error) throw error;
  return true;
}

export async function fetchSavedRecipes(userId: string) {
  const supabase = getSupabase();

  // Read the saved rows first, then the recipes. This avoids relying on
  // embedded-resource ordering, which fails when saved_recipes is empty or
  // when the relationship is not in the API schema cache.
  const { data: savedRows, error: savedError } = await supabase
    .from('saved_recipes')
    .select('recipe_id')
    .eq('user_id', userId);
  if (savedError) throw savedError;

  const ids = (savedRows || []).map((row) => row.recipe_id as string);
  if (!ids.length) return [];

  const { data: recipes, error: recipesError } = await supabase
    .from('recipes')
    .select('*')
    .in('id', ids);
  if (recipesError) throw recipesError;

  const byId = new Map((recipes || []).map((recipe) => [recipe.id, recipe as Recipe]));
  return ids
    .map((id) => byId.get(id))
    .filter((recipe): recipe is Recipe => Boolean(recipe));
}

export async function fetchSavedRecipeIds() {
  const {
    data: { user },
  } = await getSupabase().auth.getUser();
  if (!user) return [] as string[];

  const { data, error } = await getSupabase()
    .from('saved_recipes')
    .select('recipe_id')
    .eq('user_id', user.id);
  if (error) throw error;
  return (data || []).map((item) => item.recipe_id as string);
}

export async function isRecipeSaved(recipeId: string) {
  const ids = await fetchSavedRecipeIds();
  return ids.includes(recipeId);
}
