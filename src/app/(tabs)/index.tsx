import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { promptLogin } from '@/lib/authPrompt';
import { formatCount, recipeCategories } from '@/lib/format';
import { fetchRecipes, fetchSavedRecipeIds, toggleSavedRecipe } from '@/services/recipes';
import { Recipe } from '@/types/recipe';

const CATEGORIES = [
  { label: 'Breakfast', icon: 'bread-slice-outline' as const },
  { label: 'Lunch', icon: 'hamburger' as const },
  { label: 'Dinner', icon: 'food-drumstick-outline' as const },
  { label: 'Dessert', icon: 'ice-cream' as const },
  { label: 'Western', icon: 'pizza' as const },
  { label: 'Asian', icon: 'noodles' as const },
  { label: 'Drinks', icon: 'glass-cocktail' as const },
  { label: 'Meat', icon: 'food-steak' as const },
];

export default function HomeScreen() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [data, saved] = await Promise.all([
        fetchRecipes(),
        fetchSavedRecipeIds().catch(() => [] as string[]),
      ]);
      setRecipes(data);
      setSavedIds(saved);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load recipes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const displayName = user
    ? (user.user_metadata?.full_name as string | undefined)?.split(' ')[0] ||
      user.email?.split('@')[0] ||
      'Chef'
    : 'Guest';

  const daily = recipes[0] ?? null;
  const easyRecipes = recipes.filter((recipe) => recipe.difficulty === 'Easy').slice(0, 6);
  const indonesianRecipes = recipes
    .filter((recipe) => recipeCategories(recipe.category).includes('Indonesian'))
    .slice(0, 6);

  async function handleBookmark() {
    if (!daily) return;
    if (!user) {
      promptLogin('Log in to save recipes', 'Log in or create an account to save recipes to My Recipes.');
      return;
    }
    try {
      const next = await toggleSavedRecipe(daily.id);
      setSavedIds((prev) =>
        next ? [...prev, daily.id] : prev.filter((id) => id !== daily.id),
      );
    } catch {
      // Silently keep the previous state when the request fails.
    }
  }

  const dailySaved = daily ? savedIds.includes(daily.id) : false;

  function openCategory(category: string) {
    router.push({ pathname: '/(tabs)/discover', params: { category } });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.userRow}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={20} color={Colors.gray500} />
            </View>
            <Text style={styles.greeting}>Hello, {displayName}</Text>
          </View>

          <Pressable style={styles.bellButton}>
            <Ionicons name="notifications-outline" size={22} color={Colors.gray700} />
            <View style={styles.bellDot} />
          </Pressable>
        </View>

        {/* Daily Recipe Hero */}
        <View style={styles.dailySection}>
          <Pressable
            onPress={() =>
              daily && router.push({ pathname: '/recipe/[id]', params: { id: daily.id } })
            }
            style={styles.dailyImagePlaceholder}>
            {daily?.image_url ? (
              <Image source={{ uri: daily.image_url }} style={styles.dailyImage} contentFit="cover" />
            ) : loading ? (
              <ActivityIndicator color={Colors.primary} />
            ) : (
              <Ionicons name="restaurant-outline" size={52} color={Colors.gray400} />
            )}

            <View style={styles.dailyBadge}>
              <Text style={styles.dailyBadgeText}>Daily Recipe</Text>
            </View>

            {daily && (
              <Pressable
                onPress={(event) => {
                  event.stopPropagation();
                  handleBookmark();
                }}
                style={styles.bookmarkButton}>
                <Ionicons
                  name={dailySaved ? 'bookmark' : 'bookmark-outline'}
                  size={20}
                  color={dailySaved ? Colors.primary : Colors.gray900}
                />
              </Pressable>
            )}

            {daily && (
              <View style={styles.ratingPill}>
                <Ionicons name="star" size={14} color={Colors.primary} />
                <Text style={styles.ratingPillText}>{daily.rating_average.toFixed(1)}</Text>
              </View>
            )}
          </Pressable>

          <View style={styles.dailyBanner}>
            {daily ? (
              <>
                <View style={styles.dailyBannerLeft}>
                  <Text style={styles.dailyTitle} numberOfLines={1}>
                    {daily.title}
                  </Text>
                  <Text style={styles.dailyAuthor}>
                    by{' '}
                    <Text style={styles.dailyAuthorUnderline}>
                      {daily.author_name || 'Anonymous'}
                    </Text>
                  </Text>
                </View>
                <View style={styles.cuisineTag}>
                  <Text style={styles.cuisineTagText}>
                    {recipeCategories(daily.category)[0] || 'Recipe'}
                  </Text>
                </View>
              </>
            ) : (
              <Text style={styles.dailyAuthor}>
                {loadError ? 'Could not load recipes.' : 'No recipes yet. Create the first one!'}
              </Text>
            )}
          </View>
        </View>

        {/* White Sheet */}
        <View style={styles.sheet}>
          <View style={styles.handleBar} />

          {/* Categories Grid */}
          <View style={styles.categoriesGrid}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat.label}
                onPress={() => openCategory(cat.label)}
                style={styles.categoryItem}>
                <View style={styles.categoryCircle}>
                  <MaterialCommunityIcons name={cat.icon} size={26} color={Colors.primary} />
                </View>
                <Text style={styles.categoryLabel}>{cat.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* Easy & Simple Recipe */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Easy & Simple Recipe</Text>
            <Pressable onPress={() => router.push('/(tabs)/discover')}>
              <Text style={styles.seeMore}>See More</Text>
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator color={Colors.primary} style={styles.loading} />
          ) : easyRecipes.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}>
              {easyRecipes.map((item) => (
                <RecipeMiniCard key={item.id} recipe={item} />
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>No easy recipes yet.</Text>
          )}

          <View style={styles.sectionDivider} />

          {/* Indonesian Food */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Indonesian Food</Text>
            <Pressable onPress={() => router.push('/(tabs)/discover')}>
              <Text style={styles.seeMore}>See More</Text>
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator color={Colors.primary} style={styles.loading} />
          ) : indonesianRecipes.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}>
              {indonesianRecipes.map((item) => (
                <RecipeMiniCard key={item.id} recipe={item} />
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>No Indonesian recipes yet.</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function RecipeMiniCard({ recipe }: { recipe: Recipe }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
      style={styles.card}>
      <View style={styles.cardImagePlaceholder}>
        {recipe.image_url ? (
          <Image source={{ uri: recipe.image_url }} style={styles.cardImage} contentFit="cover" />
        ) : (
          <Ionicons name="image-outline" size={32} color={Colors.gray400} />
        )}
      </View>
      <Text style={styles.cardTitle} numberOfLines={2}>
        {recipe.title}
      </Text>
      <View style={styles.cardRatingRow}>
        <Ionicons name="star" size={12} color={Colors.primary} />
        <Text style={styles.cardRatingText}>
          {recipe.rating_average.toFixed(1)} | {formatCount(recipe.rating_count)}{' '}
          {recipe.rating_count === 1 ? 'Review' : 'Reviews'}
        </Text>
      </View>
      <View style={styles.cardAuthorRow}>
        <Ionicons name="checkmark-circle" size={14} color="#2F80ED" />
        <Text style={styles.cardAuthorText} numberOfLines={1}>
          {recipe.author_name || 'Anonymous'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.gray200,
  },
  greeting: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 18,
    color: Colors.black,
  },
  bellButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: Colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2F80ED',
  },
  dailySection: {
    backgroundColor: Colors.primary,
  },
  dailyImagePlaceholder: {
    height: 170,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dailyImage: {
    width: '100%',
    height: '100%',
  },
  dailyBadge: {
    position: 'absolute',
    top: 14,
    left: 16,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  dailyBadgeText: {
    color: Colors.white,
    fontFamily: 'Montserrat-Bold',
    fontSize: 12,
  },
  bookmarkButton: {
    position: 'absolute',
    top: 14,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingPill: {
    position: 'absolute',
    bottom: 12,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.white,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  ratingPillText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 12,
    color: Colors.black,
  },
  dailyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 28,
    gap: 12,
  },
  dailyBannerLeft: {
    gap: 2,
    flex: 1,
  },
  dailyTitle: {
    color: Colors.white,
    fontFamily: 'Montserrat-Bold',
    fontSize: 18,
  },
  dailyAuthor: {
    color: Colors.white,
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
  },
  dailyAuthorUnderline: {
    textDecorationLine: 'underline',
    fontFamily: 'Montserrat-SemiBold',
  },
  cuisineTag: {
    backgroundColor: Colors.white,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  cuisineTagText: {
    color: Colors.primary,
    fontFamily: 'Montserrat-Bold',
    fontSize: 12,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    marginTop: -16,
    paddingTop: 12,
  },
  handleBar: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gray200,
    alignSelf: 'center',
    marginBottom: 18,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    rowGap: 16,
    marginBottom: 22,
  },
  categoryItem: {
    width: '25%',
    alignItems: 'center',
    gap: 6,
  },
  categoryCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: Colors.gray200,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryLabel: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 11,
    color: Colors.black,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 17,
    color: Colors.black,
  },
  seeMore: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 13,
    color: Colors.primary,
  },
  horizontalList: {
    paddingHorizontal: 18,
    gap: 14,
  },
  loading: {
    marginVertical: 24,
  },
  emptyText: {
    paddingHorizontal: 18,
    paddingVertical: 18,
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: Colors.gray500,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: Colors.gray100,
    marginVertical: 20,
    marginHorizontal: 18,
  },
  card: {
    width: 142,
    gap: 5,
  },
  cardImagePlaceholder: {
    width: 142,
    height: 142,
    borderRadius: 12,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 14,
    color: Colors.black,
    lineHeight: 18,
  },
  cardRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardRatingText: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 11,
    color: Colors.gray700,
  },
  cardAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardAuthorText: {
    fontFamily: 'Montserrat-Medium',
    fontSize: 11,
    color: Colors.gray700,
    textDecorationLine: 'underline',
    flex: 1,
  },
});
