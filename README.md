# Recipe Sharing App

React Native + Expo application based on the analyzed Figma UI kit.

## Stack

- React Native
- Expo
- JavaScript / TypeScript
- Expo Router
- Supabase Authentication
- Supabase PostgreSQL
- Supabase Storage
- Supabase Row Level Security (recipes, saved recipes, reviews, likes, comments)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and add the Supabase URL and anon key.

3. Run the SQL files in the Supabase SQL Editor, in this order:
   - `supabase/schema.sql` — creates `recipes`, `saved_recipes`, Row Level Security policies, and the public `recipe-images` storage bucket.
   - `supabase/social.sql` — adds the `author_name` column, `reviews`, `recipe_likes`, `recipe_comments`, and the triggers that keep rating/like/comment counters in sync.
   - `supabase/self-review-guard.sql` — only needed for existing databases: prevents users from reviewing their own recipes (fresh installs already get this from `social.sql`).
   - `supabase/seed.sql` — optional demo data (6 sample recipes). Sign up in the app first so the recipes have an owner.

   If tables already exist but the app reports permission errors (for example on My Recipes), run `supabase/fix-table-permissions.sql` to re-apply grants and policies.

4. Start the app:

   ```bash
   npm start
   ```

Open it using Expo Go by scanning the QR code.
