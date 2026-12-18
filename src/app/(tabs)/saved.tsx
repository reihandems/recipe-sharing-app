import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthGate } from '@/components/AuthGate';
import { RecipeActions } from '@/components/RecipeActions';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { errorMessage } from '@/lib/errors';
import { formatReviews } from '@/lib/format';
import { fetchMyRecipes, fetchSavedRecipes } from '@/services/recipes';
import { Recipe } from '@/types/recipe';

export default function MyRecipesScreen() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'uploaded' | 'saved'>('uploaded');
  const [uploaded, setUploaded] = useState<Recipe[]>([]);
  const [saved, setSaved] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savedError, setSavedError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setUploadError(null);
    setSavedError(null);

    // Load both tabs independently: a failure in one must not blank the other.
    const [mine, bookmarked] = await Promise.allSettled([
      fetchMyRecipes(user.id),
      fetchSavedRecipes(user.id),
    ]);

    if (mine.status === 'fulfilled') {
      setUploaded(mine.value);
    } else {
      setUploadError(errorMessage(mine.reason, 'Could not load your recipes.'));
    }

    if (bookmarked.status === 'fulfilled') {
      setSaved(bookmarked.value);
    } else {
      setSavedError(errorMessage(bookmarked.reason, 'Could not load saved recipes.'));
    }

    setLoading(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!user) {
    return (
      <AuthGate
        icon="bookmark-outline"
        title="Your recipes, all in one place"
        message="Log in or create an account to see the recipes you have uploaded and saved."
      />
    );
  }

  const items = activeTab === 'uploaded' ? uploaded : saved;
  const activeError = activeTab === 'uploaded' ? uploadError : savedError;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>My Recipes</Text>
        <Pressable style={styles.filterButton}>
          <Ionicons name="options-outline" size={20} color={Colors.gray700} />
        </Pressable>
      </View>

      {/* Tabs */}
      <View style={styles.tabsRow}>
        <Pressable
          onPress={() => setActiveTab('uploaded')}
          style={[styles.tabItem, activeTab === 'uploaded' && styles.tabItemActive]}>
          <Text style={[styles.tabText, activeTab === 'uploaded' && styles.tabTextActive]}>
            Uploaded
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('saved')}
          style={[styles.tabItem, activeTab === 'saved' && styles.tabItemActive]}>
          <Text style={[styles.tabText, activeTab === 'saved' && styles.tabTextActive]}>
            Saved Recipes
          </Text>
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <ActivityIndicator color={Colors.primary} style={styles.stateBox} />
        ) : activeError ? (
          <View style={styles.stateBox}>
            <Text style={styles.stateText}>{activeError}</Text>
            <Text onPress={load} style={styles.retry}>
              Tap to retry
            </Text>
          </View>
        ) : items.length === 0 ? (
          <View style={styles.stateBox}>
            <Text style={styles.stateText}>
              {activeTab === 'uploaded'
                ? 'You have not created a recipe yet.'
                : 'You have not saved any recipe yet.'}
            </Text>
            {activeTab === 'uploaded' && (
              <Text onPress={() => router.push('/(tabs)/create')} style={styles.retry}>
                Create a recipe
              </Text>
            )}
          </View>
        ) : (
          <View style={styles.grid}>
            {items.map((item) => (
              <View key={item.id} style={styles.card}>
                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/recipe/[id]', params: { id: item.id } })
                  }
                  style={styles.cardPressable}>
                  <View style={styles.cardImagePlaceholder}>
                    {item.image_url ? (
                      <Image
                        source={{ uri: item.image_url }}
                        style={styles.cardImage}
                        contentFit="cover"
                      />
                    ) : (
                      <Ionicons name="image-outline" size={34} color={Colors.gray400} />
                    )}
                  </View>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={12} color={Colors.primary} />
                    <Text style={styles.ratingText}>
                      {item.rating_average.toFixed(1)} | {formatReviews(item.rating_count)}
                    </Text>
                  </View>
                  <View style={styles.authorRow}>
                    <Ionicons name="checkmark-circle" size={13} color="#2F80ED" />
                    <Text style={styles.authorText} numberOfLines={1}>
                      {item.author_name || 'Anonymous'}
                    </Text>
                  </View>
                </Pressable>

                {activeTab === 'uploaded' && (
                  <RecipeActions
                    recipe={item}
                    onDeleted={(id) => {
                      setUploaded((prev) => prev.filter((recipe) => recipe.id !== id));
                      setSaved((prev) => prev.filter((recipe) => recipe.id !== id));
                    }}
                  />
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
  },
  title: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 22,
    color: Colors.black,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
    paddingHorizontal: 18,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: Colors.primary,
  },
  tabText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 14,
    color: Colors.gray500,
  },
  tabTextActive: {
    color: Colors.primary,
  },
  scrollContent: {
    padding: 18,
  },
  stateBox: {
    marginVertical: 24,
    gap: 8,
  },
  stateText: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: Colors.gray500,
  },
  retry: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
    color: Colors.primary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 20,
  },
  card: {
    width: '48%',
    gap: 6,
  },
  cardPressable: {
    gap: 5,
  },
  cardImagePlaceholder: {
    height: 148,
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
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 11,
    color: Colors.gray700,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  authorText: {
    fontFamily: 'Montserrat-Medium',
    fontSize: 11,
    color: Colors.gray700,
    textDecorationLine: 'underline',
    flex: 1,
  },
});
