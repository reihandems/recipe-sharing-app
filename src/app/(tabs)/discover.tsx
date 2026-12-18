import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { promptLogin } from '@/lib/authPrompt';
import { formatCount, prepTimeLabel, recipeCategories } from '@/lib/format';
import {
  addRecipeComment,
  fetchLikedRecipeIds,
  fetchRecipeComments,
  toggleRecipeLike,
} from '@/services/social';
import { fetchRecipes } from '@/services/recipes';
import { Recipe, RecipeComment } from '@/types/recipe';

const CUISINE_CARDS = [
  { label: 'WESTERN', bg: '#FDE68A' },
  { label: 'EASTERN', bg: '#FCA5A5' },
  { label: 'MEDITERRANEAN', bg: '#93C5FD' },
];

const FILTER_TABS = ['Popular', 'Trending', 'Latest', 'Easy and Simple'];

export default function DiscoverScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ category?: string }>();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('Popular');
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [commentRecipeId, setCommentRecipeId] = useState<string | null>(null);
  const [comments, setComments] = useState<RecipeComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [data, liked] = await Promise.all([
        fetchRecipes(),
        fetchLikedRecipeIds().catch(() => [] as string[]),
      ]);
      setRecipes(data);
      setLikedIds(liked);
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

  useEffect(() => {
    if (params.category) {
      setCuisine(params.category);
    }
  }, [params.category]);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = recipes.filter((recipe) => {
      if (!q) return true;
      return (
        recipe.title.toLowerCase().includes(q) ||
        (recipe.description ?? '').toLowerCase().includes(q) ||
        (recipe.author_name ?? '').toLowerCase().includes(q)
      );
    });

    if (cuisine) {
      list = list.filter((recipe) =>
        recipeCategories(recipe.category).some(
          (item) => item.toLowerCase() === cuisine.toLowerCase(),
        ),
      );
    }

    if (activeTab === 'Easy and Simple') {
      list = list.filter((recipe) => recipe.difficulty === 'Easy');
    }

    const sorted = [...list];
    if (activeTab === 'Popular') {
      sorted.sort(
        (a, b) =>
          b.rating_average - a.rating_average ||
          b.rating_count - a.rating_count ||
          b.like_count - a.like_count,
      );
    } else if (activeTab === 'Trending') {
      sorted.sort((a, b) => b.like_count - a.like_count);
    } else if (activeTab === 'Latest') {
      sorted.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
    } else {
      sorted.sort((a, b) => b.rating_average - a.rating_average);
    }
    return sorted;
  }, [recipes, search, cuisine, activeTab]);

  const activeCommentRecipe = useMemo(
    () => recipes.find((recipe) => recipe.id === commentRecipeId) ?? null,
    [recipes, commentRecipeId],
  );

  async function toggleLike(recipe: Recipe) {
    if (!user) {
      promptLogin('Log in to like recipes', 'Log in or create an account to like recipes.');
      return;
    }
    const wasLiked = likedIds.includes(recipe.id);
    setLikedIds((prev) =>
      wasLiked ? prev.filter((id) => id !== recipe.id) : [...prev, recipe.id],
    );
    setRecipes((prev) =>
      prev.map((item) =>
        item.id === recipe.id
          ? { ...item, like_count: Math.max(0, (item.like_count ?? 0) + (wasLiked ? -1 : 1)) }
          : item,
      ),
    );

    try {
      await toggleRecipeLike(recipe.id);
    } catch {
      setLikedIds((prev) =>
        wasLiked ? [...prev, recipe.id] : prev.filter((id) => id !== recipe.id),
      );
      setRecipes((prev) =>
        prev.map((item) =>
          item.id === recipe.id
            ? { ...item, like_count: Math.max(0, (item.like_count ?? 0) + (wasLiked ? 1 : -1)) }
            : item,
        ),
      );
    }
  }

  async function openComments(recipe: Recipe) {
    setCommentRecipeId(recipe.id);
    setComments([]);
    setCommentsLoading(true);
    try {
      setComments(await fetchRecipeComments(recipe.id));
    } catch (error) {
      Alert.alert('Comments', error instanceof Error ? error.message : 'Could not load comments.');
    } finally {
      setCommentsLoading(false);
    }
  }

  async function handleAddComment() {
    if (!user) {
      promptLogin('Log in to comment', 'Log in or create an account to join the conversation.');
      return;
    }
    if (!commentInput.trim() || !commentRecipeId) return;
    setSendingComment(true);
    try {
      const comment = await addRecipeComment(commentRecipeId, commentInput);
      setComments((prev) => [...prev, comment]);
      setRecipes((prev) =>
        prev.map((item) =>
          item.id === commentRecipeId
            ? { ...item, comment_count: (item.comment_count ?? 0) + 1 }
            : item,
        ),
      );
      setCommentInput('');
    } catch (error) {
      Alert.alert('Comment failed', error instanceof Error ? error.message : 'Unknown error.');
    } finally {
      setSendingComment(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Discover</Text>
          <Pressable style={styles.filterButton} onPress={() => setCuisine(null)}>
            <Ionicons name="options-outline" size={20} color={Colors.gray700} />
          </Pressable>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color={Colors.gray700} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="What are you cooking today?"
            placeholderTextColor={Colors.gray400}
            style={styles.searchInput}
          />
        </View>

        {/* Cuisine Cards */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cuisineList}>
          {CUISINE_CARDS.map((item) => {
            const active = cuisine?.toLowerCase() === item.label.toLowerCase();
            return (
              <Pressable
                key={item.label}
                onPress={() => setCuisine(active ? null : item.label)}
                style={[
                  styles.cuisineCard,
                  { backgroundColor: item.bg },
                  active && styles.cuisineCardActive,
                ]}>
                <View style={styles.cuisineOverlay}>
                  <Text style={styles.cuisineLabel}>{item.label}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsList}>
          {FILTER_TABS.map((tab) => {
            const active = tab === activeTab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tabPill, active && styles.tabPillActive]}>
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Section Title */}
        <Text style={styles.sectionTitle}>
          {cuisine ? `${activeTab} · ${cuisine}` : `${activeTab} Recipes`}
        </Text>

        {loading ? (
          <ActivityIndicator color={Colors.primary} style={styles.stateBox} />
        ) : loadError ? (
          <View style={styles.stateBox}>
            <Text style={styles.stateText}>{loadError}</Text>
            <Pressable onPress={load}>
              <Text style={styles.retry}>Tap to retry</Text>
            </Pressable>
          </View>
        ) : filteredRecipes.length === 0 ? (
          <Text style={[styles.stateBox, styles.stateText]}>
            No recipes match your search yet.
          </Text>
        ) : (
          <View style={styles.grid}>
            {filteredRecipes.map((item) => {
              const liked = likedIds.includes(item.id);
              return (
                <View key={item.id} style={styles.card}>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/recipe/[id]', params: { id: item.id } })
                    }
                    style={styles.cardImagePlaceholder}>
                    {item.image_url ? (
                      <Image
                        source={{ uri: item.image_url }}
                        style={styles.cardImage}
                        contentFit="cover"
                      />
                    ) : (
                      <Ionicons name="image-outline" size={36} color={Colors.gray400} />
                    )}
                  </Pressable>

                  {/* Social Actions */}
                  <View style={styles.socialRow}>
                    <Pressable onPress={() => toggleLike(item)} style={styles.socialItem}>
                      <Ionicons
                        name={liked ? 'heart' : 'heart-outline'}
                        size={20}
                        color={liked ? '#E11D48' : Colors.gray500}
                      />
                      <Text style={styles.socialCount}>{formatCount(item.like_count)}</Text>
                    </Pressable>

                    <Pressable onPress={() => openComments(item)} style={styles.socialItem}>
                      <Ionicons name="chatbubble-ellipses" size={19} color={Colors.gray500} />
                      <Text style={styles.socialCount}>{formatCount(item.comment_count)}</Text>
                    </Pressable>

                    <View style={styles.socialItem}>
                      <Ionicons name="arrow-redo" size={19} color={Colors.gray500} />
                      <Text style={styles.socialCount}>{item.difficulty ?? '–'}</Text>
                    </View>
                  </View>

                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.cardDesc} numberOfLines={2}>
                    {item.description || 'No description yet.'}
                  </Text>

                  <View style={styles.metaRow}>
                    <Ionicons name="time" size={13} color={Colors.gray500} />
                    <Text style={styles.metaText}>{prepTimeLabel(item) || '—'}</Text>
                  </View>

                  <View style={styles.metaRow}>
                    <Ionicons name="checkmark-circle" size={13} color="#2F80ED" />
                    <Text style={styles.authorText} numberOfLines={1}>
                      {item.author_name || 'Anonymous'}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/recipe/[id]', params: { id: item.id } })
                    }
                    style={styles.detailsButton}>
                    <Text style={styles.detailsButtonText}>See Details</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Comment Modal */}
      <Modal
        visible={!!activeCommentRecipe}
        animationType="slide"
        transparent
        onRequestClose={() => setCommentRecipeId(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                Comments · {activeCommentRecipe?.title}
              </Text>
              <Pressable onPress={() => setCommentRecipeId(null)}>
                <Ionicons name="close" size={22} color={Colors.black} />
              </Pressable>
            </View>

            <ScrollView style={styles.commentsList} contentContainerStyle={{ gap: 12 }}>
              {commentsLoading ? (
                <ActivityIndicator color={Colors.primary} />
              ) : comments.length ? (
                comments.map((comment) => (
                  <View key={comment.id} style={styles.commentItem}>
                    <Text style={styles.commentUser}>{comment.user_name}</Text>
                    <Text style={styles.commentText}>{comment.body}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.emptyComments}>No comments yet. Be the first to comment!</Text>
              )}
            </ScrollView>

            {user ? (
              <View style={styles.commentInputRow}>
                <TextInput
                  value={commentInput}
                  onChangeText={setCommentInput}
                  placeholder="Write a comment..."
                  placeholderTextColor={Colors.gray400}
                  style={styles.commentInput}
                  editable={!sendingComment}
                />
                <Pressable
                  onPress={handleAddComment}
                  disabled={sendingComment}
                  style={styles.sendButton}>
                  {sendingComment ? (
                    <ActivityIndicator color={Colors.white} size="small" />
                  ) : (
                    <Ionicons name="send" size={18} color={Colors.white} />
                  )}
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={() =>
                  promptLogin(
                    'Log in to comment',
                    'Log in or create an account to join the conversation.',
                  )
                }
                style={styles.loginToComment}>
                <Ionicons name="log-in-outline" size={18} color={Colors.primary} />
                <Text style={styles.loginToCommentText}>Log in to write a comment</Text>
              </Pressable>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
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
  searchBox: {
    marginHorizontal: 18,
    height: 48,
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Montserrat-Regular',
    fontSize: 13,
    color: Colors.black,
  },
  cuisineList: {
    paddingHorizontal: 18,
    gap: 12,
    marginBottom: 18,
  },
  cuisineCard: {
    width: 132,
    height: 176,
    borderRadius: 14,
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cuisineCardActive: {
    borderColor: Colors.primary,
  },
  cuisineOverlay: {
    flex: 1,
    width: '100%',
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuisineLabel: {
    color: Colors.white,
    fontFamily: 'Montserrat-Bold',
    fontSize: 15,
    letterSpacing: 0.5,
  },
  tabsList: {
    paddingHorizontal: 18,
    gap: 10,
    marginBottom: 18,
  },
  tabPill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.gray300,
    backgroundColor: Colors.white,
  },
  tabPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
    color: Colors.gray700,
  },
  tabTextActive: {
    color: Colors.white,
  },
  sectionTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 17,
    color: Colors.black,
    paddingHorizontal: 18,
    marginBottom: 14,
  },
  stateBox: {
    marginHorizontal: 18,
    marginVertical: 28,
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
    paddingHorizontal: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 22,
  },
  card: {
    width: '48%',
    gap: 6,
  },
  cardImagePlaceholder: {
    height: 165,
    borderRadius: 12,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 4,
  },
  socialItem: {
    alignItems: 'center',
    gap: 2,
  },
  socialCount: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 11,
    color: Colors.black,
  },
  cardTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 14,
    color: Colors.black,
  },
  cardDesc: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 11,
    color: Colors.gray700,
    lineHeight: 16,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 11,
    color: Colors.gray700,
  },
  authorText: {
    fontFamily: 'Montserrat-Medium',
    fontSize: 11,
    color: Colors.gray700,
    textDecorationLine: 'underline',
    flex: 1,
  },
  detailsButton: {
    marginTop: 4,
    height: 36,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsButtonText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 12,
    color: Colors.primary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '65%',
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  modalTitle: {
    flex: 1,
    fontFamily: 'Montserrat-Bold',
    fontSize: 16,
    color: Colors.black,
  },
  commentsList: {
    maxHeight: 260,
  },
  commentItem: {
    backgroundColor: Colors.gray100,
    padding: 12,
    borderRadius: 12,
    gap: 4,
  },
  commentUser: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 12,
    color: Colors.black,
  },
  commentText: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 13,
    color: Colors.gray900,
  },
  emptyComments: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 13,
    color: Colors.gray500,
    textAlign: 'center',
    paddingVertical: 20,
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  commentInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: 22,
    paddingHorizontal: 14,
    fontFamily: 'Montserrat-Regular',
    fontSize: 13,
    color: Colors.black,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginToComment: {
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loginToCommentText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 13,
    color: Colors.primary,
  },
});
