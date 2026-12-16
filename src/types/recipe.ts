export type Recipe = {
  id: string;
  user_id: string;
  author_name: string | null;
  title: string;
  description: string | null;
  image_url: string | null;
  prep_time: number | null;
  cook_time: number | null;
  servings: number | null;
  category: string | null;
  difficulty: 'Easy' | 'Medium' | 'Hard' | null;
  ingredients: string[];
  instructions: string[];
  rating_average: number;
  rating_count: number;
  like_count: number;
  comment_count: number;
  created_at: string;
};

export type RecipeInput = Omit<
  Recipe,
  | 'id'
  | 'user_id'
  | 'author_name'
  | 'rating_average'
  | 'rating_count'
  | 'like_count'
  | 'comment_count'
  | 'created_at'
>;

export type RecipeSort = 'latest' | 'popular' | 'trending';

export type Review = {
  id: string;
  recipe_id: string;
  user_id: string;
  user_name: string;
  rating: number;
  body: string | null;
  created_at: string;
  updated_at: string;
};

export type RecipeComment = {
  id: string;
  recipe_id: string;
  user_id: string;
  user_name: string;
  body: string;
  created_at: string;
};
