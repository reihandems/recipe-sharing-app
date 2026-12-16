import { getSupabase } from '@/lib/supabase';
import { RecipeComment, Review } from '@/types/recipe';

async function currentUser() {
  const {
    data: { user },
  } = await getSupabase().auth.getUser();
  if (!user) throw new Error('You must be signed in.');
  const fullName = (user.user_metadata?.full_name as string | undefined)?.trim();
  return { user, name: fullName || user.email?.split('@')[0] || 'Anonymous' };
}

export async function fetchReviews(recipeId: string) {
  const { data, error } = await getSupabase()
    .from('reviews')
    .select('*')
    .eq('recipe_id', recipeId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Review[];
}

export async function submitReview(recipeId: string, rating: number, body: string) {
  const { user, name } = await currentUser();

  const { data, error } = await getSupabase()
    .from('reviews')
    .upsert(
      {
        recipe_id: recipeId,
        user_id: user.id,
        user_name: name,
        rating,
        body: body.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'recipe_id,user_id' },
    )
    .select('*')
    .single();
  if (error) throw error;
  return data as Review;
}

export async function deleteReview(reviewId: string) {
  const { error } = await getSupabase().from('reviews').delete().eq('id', reviewId);
  if (error) throw error;
}

export async function fetchRecipeComments(recipeId: string) {
  const { data, error } = await getSupabase()
    .from('recipe_comments')
    .select('*')
    .eq('recipe_id', recipeId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []) as RecipeComment[];
}

export async function addRecipeComment(recipeId: string, body: string) {
  const { user, name } = await currentUser();

  const { data, error } = await getSupabase()
    .from('recipe_comments')
    .insert({ recipe_id: recipeId, user_id: user.id, user_name: name, body: body.trim() })
    .select('*')
    .single();
  if (error) throw error;
  return data as RecipeComment;
}

export async function fetchLikedRecipeIds() {
  const {
    data: { user },
  } = await getSupabase().auth.getUser();
  if (!user) return [] as string[];

  const { data, error } = await getSupabase()
    .from('recipe_likes')
    .select('recipe_id')
    .eq('user_id', user.id);
  if (error) throw error;
  return (data || []).map((item) => item.recipe_id as string);
}

export async function toggleRecipeLike(recipeId: string) {
  const {
    data: { user },
  } = await getSupabase().auth.getUser();
  if (!user) throw new Error('You must be signed in.');

  const { data: existing } = await getSupabase()
    .from('recipe_likes')
    .select('id')
    .eq('recipe_id', recipeId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await getSupabase()
      .from('recipe_likes')
      .delete()
      .eq('id', existing.id);
    if (error) throw error;
    return false;
  }

  const { error } = await getSupabase()
    .from('recipe_likes')
    .insert({ recipe_id: recipeId, user_id: user.id });
  if (error) throw error;
  return true;
}
