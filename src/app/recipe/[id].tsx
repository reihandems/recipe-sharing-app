import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { errorMessage } from '@/lib/errors';
import {
  formatCount,
  formatDate,
  parseIngredient,
  prepTimeLabel,
  recipeCategories,
} from '@/lib/format';
import { fetchRecipe, isRecipeSaved, toggleSavedRecipe } from '@/services/recipes';
import {
  fetchLikedRecipeIds,
  fetchReviews,
  submitReview,
  toggleRecipeLike,
} from '@/services/social';
import { Recipe, Review } from '@/types/recipe';

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [liked, setLiked] = useState(false);
  const [showAllIngredients, setShowAllIngredients] = useState(false);
  const [showAllSteps, setShowAllSteps] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoadError(null);
    setLoading(true);
    try {
      const [data, savedState, reviewList, likedIds] = await Promise.all([
        fetchRecipe(id),
        isRecipeSaved(id).catch(() => false),
        fetchReviews(id).catch(() => [] as Review[]),
        fetchLikedRecipeIds().catch(() => [] as string[]),
      ]);
      setRecipe(data);
      setSaved(savedState);
      setReviews(reviewList);
      setLiked(likedIds.includes(id));

      const myReview = user ? reviewList.find((review) => review.user_id === user.id) : undefined;
      if (myReview) {
        setUserRating(myReview.rating);
        setReviewText(myReview.body ?? '');
      }
    } catch (error) {
      setLoadError(errorMessage(error, 'Could not load this recipe.'));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave() {
    if (!id) return;
    if (!user) {
      promptLogin('Log in to save recipes', 'Log in or create an account to save this recipe.');
      return;
    }
    try {
      const next = await toggleSavedRecipe(id);
      setSaved(next);
    } catch {
      setSaved((prev) => !prev);
    }
  }

  async function handleLike() {
    if (!id) return;
    if (!user) {
      promptLogin('Log in to like recipes', 'Log in or create an account to like this recipe.');
      return;
    }
    const wasLiked = liked;
    setLiked(!wasLiked);
    setRecipe((prev) =>
      prev
        ? {
            ...prev,
            like_count: Math.max(0, (prev.like_count ?? 0) + (wasLiked ? -1 : 1)),
          }
        : prev,
    );

    try {
      await toggleRecipeLike(id);
    } catch {
      setLiked(wasLiked);
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              like_count: Math.max(0, (prev.like_count ?? 0) + (wasLiked ? 1 : -1)),
            }
          : prev,
      );
    }
  }

  async function handleSubmitReview() {
    if (!id) return;
    if (!user) {
      promptLogin('Log in to review', 'Log in or create an account to review this recipe.');
      return;
    }
    if (recipe?.user_id === user.id) {
      Alert.alert('Not allowed', 'You cannot review your own recipe.');
      return;
    }
    if (!reviewText.trim()) {
      Alert.alert('Review', 'Please write a short review first.');
      return;
    }
    const rating = userRating || 5;
    setSubmitting(true);
    try {
      await submitReview(id, rating, reviewText);
      const [reviewList, freshRecipe] = await Promise.all([
        fetchReviews(id),
        fetchRecipe(id),
      ]);
      setReviews(reviewList);
      setRecipe(freshRecipe);
      setReviewText('');
      setUserRating(0);
    } catch (error) {
      Alert.alert('Could not post review', errorMessage(error, 'Unknown error.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ActivityIndicator color={Colors.primary} style={styles.centerBox} />
      </SafeAreaView>
    );
  }

  if (loadError || !recipe) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Pressable onPress={() => router.back()} style={styles.backButtonFallback}>
          <Ionicons name="arrow-back" size={20} color={Colors.black} />
        </Pressable>
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{loadError || 'Recipe not found.'}</Text>
          <Text onPress={load} style={styles.retryText}>
            Tap to retry
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const tags = [
    ...recipeCategories(recipe.category),
    ...(recipe.difficulty ? [recipe.difficulty] : []),
  ];
  const isOwner = Boolean(user && recipe.user_id === user.id);
  const ingredients = recipe.ingredients.map(parseIngredient);
  const visibleIngredients = showAllIngredients ? ingredients : ingredients.slice(0, 3);
  const steps = recipe.instructions;
  const visibleSteps = showAllSteps ? steps : steps.slice(0, 1);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Hero Image */}
        <View style={styles.heroContainer}>
          {recipe.image_url ? (
            <Image source={{ uri: recipe.image_url }} style={styles.heroImage} contentFit="cover" />
          ) : (
            <View style={styles.heroPlaceholder}>
              <Ionicons name="restaurant-outline" size={56} color={Colors.gray400} />
            </View>
          )}

          <Pressable onPress={() => router.back()} style={styles.backOverlayButton}>
            <Ionicons name="arrow-back" size={20} color={Colors.black} />
          </Pressable>
        </View>

        <View style={styles.body}>
          {/* Title & Rating */}
          <View style={styles.titleRow}>
            <Text style={styles.title}>{recipe.title}</Text>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={14} color={Colors.primary} />
              <Text style={styles.ratingText}>{recipe.rating_average.toFixed(1)}</Text>
            </View>
          </View>

          {/* Author, Date & Duration */}
          <View style={styles.metaRow}>
            <Ionicons name="person-circle-outline" size={14} color={Colors.gray500} />
            <Text style={styles.metaText}>{recipe.author_name || 'Anonymous'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>{formatDate(recipe.created_at)}</Text>
            {prepTimeLabel(recipe) && (
              <View style={styles.durationRow}>
                <Ionicons name="time" size={14} color={Colors.gray500} />
                <Text style={styles.metaText}>{prepTimeLabel(recipe)}</Text>
              </View>
            )}
            {recipe.servings ? (
              <View style={styles.durationRow}>
                <Ionicons name="people-outline" size={14} color={Colors.gray500} />
                <Text style={styles.metaText}>{recipe.servings} servings</Text>
              </View>
            ) : null}
          </View>

          {recipe.description ? (
            <Text style={styles.description}>{recipe.description}</Text>
          ) : null}

          {/* Tags */}
          {tags.length > 0 && (
            <View style={styles.tagsRow}>
              {tags.map((tag) => (
                <View key={tag} style={styles.tagPill}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Ingredients */}
          <Text style={styles.sectionTitle}>Ingredients</Text>
          <View style={styles.card}>
            {ingredients.length === 0 ? (
              <Text style={styles.emptyText}>No ingredients listed.</Text>
            ) : (
              <>
                {visibleIngredients.map((item, idx) => (
                  <View
                    key={`${item.name}-${idx}`}
                    style={[
                      styles.ingredientRow,
                      idx < visibleIngredients.length - 1 && styles.rowDivider,
                    ]}>
                    <Text style={styles.ingredientName}>{item.name}</Text>
                    {item.qty ? <Text style={styles.ingredientQty}>{item.qty}</Text> : null}
                  </View>
                ))}
                {ingredients.length > 3 && (
                  <Pressable
                    onPress={() => setShowAllIngredients((prev) => !prev)}
                    style={styles.seeMoreButton}>
                    <Text style={styles.seeMoreText}>
                      {showAllIngredients ? 'See Less' : 'See More'}
                    </Text>
                    <Ionicons
                      name={showAllIngredients ? 'chevron-up' : 'chevron-down'}
                      size={14}
                      color={Colors.primary}
                    />
                  </Pressable>
                )}
              </>
            )}
          </View>

          {/* How-to */}
          <Text style={styles.sectionTitle}>How-to</Text>
          <View style={styles.card}>
            {steps.length === 0 ? (
              <Text style={styles.emptyText}>No instructions yet.</Text>
            ) : (
              <>
                {visibleSteps.map((step, idx) => (
                  <View key={`${step}-${idx}`} style={styles.stepBlock}>
                    <Text style={styles.stepTitle}>Step {idx + 1}</Text>
                    <View style={styles.bulletRow}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>{step}</Text>
                    </View>
                  </View>
                ))}
                {steps.length > 1 && (
                  <Pressable
                    onPress={() => setShowAllSteps((prev) => !prev)}
                    style={styles.seeMoreButton}>
                    <Text style={styles.seeMoreText}>{showAllSteps ? 'See Less' : 'See More'}</Text>
                    <Ionicons
                      name={showAllSteps ? 'chevron-up' : 'chevron-down'}
                      size={14}
                      color={Colors.primary}
                    />
                  </Pressable>
                )}
              </>
            )}
          </View>

          {/* How-to Videos */}
          <Text style={styles.sectionTitle}>How-to Videos</Text>
          <View style={styles.videoCard}>
            <Ionicons name="videocam-outline" size={44} color={Colors.gray400} />
            <View style={styles.playButton}>
              <Ionicons name="play" size={24} color={Colors.white} />
            </View>
            <Text style={styles.videoHint}>Video coming soon</Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsGroup}>
            <Pressable
              onPress={handleLike}
              style={[styles.likeAction, liked && styles.likeActionActive]}>
              <Ionicons
                name={liked ? 'heart' : 'heart-outline'}
                size={20}
                color={liked ? '#E11D48' : Colors.gray500}
              />
              <Text style={[styles.likeActionText, liked && styles.likeActionTextActive]}>
                {liked ? 'Liked' : 'Like'} · {formatCount(recipe.like_count)}
              </Text>
            </Pressable>

            <Pressable onPress={handleSave} style={styles.primaryAction}>
              <Ionicons name={saved ? 'checkmark' : 'add'} size={20} color={Colors.white} />
              <Text style={styles.primaryActionText}>
                {saved ? 'Added to My Recipes' : 'Add to My Recipes'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => Alert.alert('Download', 'Recipe saved for offline viewing.')}
              style={styles.secondaryAction}>
              <Ionicons name="download-outline" size={20} color={Colors.gray500} />
              <Text style={styles.secondaryActionText}>Download Recipe</Text>
            </Pressable>
          </View>

          {/* Review form: hidden for the recipe owner, login required for guests */}
          {isOwner ? (
            <View style={[styles.reviewBox, styles.ownerNotice]}>
              <Ionicons name="shield-checkmark-outline" size={22} color={Colors.primary} />
              <Text style={styles.reviewPrompt}>This is your recipe</Text>
              <Text style={styles.ownerNote}>
                You cannot review your own recipe. You can still like it.
              </Text>
            </View>
          ) : !user ? (
            <View style={[styles.reviewBox, styles.ownerNotice]}>
              <Ionicons name="chatbubble-ellipses-outline" size={22} color={Colors.primary} />
              <Text style={styles.reviewPrompt}>Want to share your thoughts?</Text>
              <Text style={styles.ownerNote}>
                Log in or create an account to review this recipe.
              </Text>
              <Pressable
                onPress={() => router.push('/(auth)/login')}
                style={styles.loginToReviewButton}>
                <Text style={styles.loginToReviewText}>Log In to Review</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.reviewBox}>
              <Text style={styles.reviewPrompt}>What do you think about the recipe?</Text>
              <View style={styles.starsInputRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Pressable key={star} onPress={() => setUserRating(star)}>
                    <Ionicons
                      name={star <= userRating ? 'star' : 'star-outline'}
                      size={28}
                      color={star <= userRating ? Colors.primary : Colors.gray400}
                    />
                  </Pressable>
                ))}
              </View>
              <View style={styles.reviewInputWrapper}>
                <Ionicons name="pencil" size={16} color={Colors.gray500} />
                <TextInput
                  value={reviewText}
                  onChangeText={setReviewText}
                  onSubmitEditing={handleSubmitReview}
                  placeholder="Write a review"
                  placeholderTextColor={Colors.gray400}
                  style={styles.reviewInput}
                  returnKeyType="send"
                  editable={!submitting}
                />
              </View>
              <Pressable
                onPress={handleSubmitReview}
                disabled={submitting}
                style={styles.postReviewButton}>
                {submitting ? (
                  <ActivityIndicator color={Colors.white} size="small" />
                ) : (
                  <Text style={styles.postReviewText}>Post Review</Text>
                )}
              </Pressable>
            </View>
          )}

          {/* Reviews List */}
          <View style={styles.reviewsHeader}>
            <Text style={styles.sectionTitle}>
              Reviews ({formatCount(recipe.rating_count)})
            </Text>
          </View>

          <View style={styles.reviewsList}>
            {reviews.length === 0 ? (
              <Text style={styles.emptyText}>No reviews yet. Be the first to review!</Text>
            ) : (
              reviews.map((review) => (
                <View key={review.id} style={styles.reviewItem}>
                  <View style={styles.reviewUserRow}>
                    <View style={styles.reviewAvatar}>
                      <Ionicons name="person" size={18} color={Colors.gray500} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.reviewNameRow}>
                        <Text style={styles.reviewUser}>{review.user_name}</Text>
                        <View style={styles.reviewStars}>
                          {Array.from({ length: review.rating }).map((_, idx) => (
                            <Ionicons key={idx} name="star" size={12} color={Colors.primary} />
                          ))}
                          <Text style={styles.reviewScore}>({review.rating})</Text>
                        </View>
                      </View>
                      <Text style={styles.reviewDate}>{formatDate(review.created_at)}</Text>
                    </View>
                  </View>
                  {review.body ? <Text style={styles.reviewBody}>{review.body}</Text> : null}
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  scrollContent: { paddingBottom: 32 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  errorText: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 13,
    color: Colors.gray700,
    textAlign: 'center',
  },
  retryText: { fontFamily: 'Montserrat-SemiBold', fontSize: 12, color: Colors.primary },
  backButtonFallback: {
    marginTop: 12,
    marginLeft: 16,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroContainer: {
    height: 250,
    backgroundColor: Colors.gray100,
    position: 'relative',
  },
  heroImage: { width: '100%', height: '100%' },
  heroPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backOverlayButton: {
    position: 'absolute',
    top: 14,
    left: 16,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 18,
    gap: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    flex: 1,
    fontFamily: 'Montserrat-Bold',
    fontSize: 22,
    color: Colors.black,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  ratingText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 12,
    color: Colors.black,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: Colors.gray500,
  },
  description: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 13,
    lineHeight: 20,
    color: Colors.gray900,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagPill: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  tagText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 11,
    color: Colors.primary,
  },
  sectionTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 16,
    color: Colors.black,
    marginTop: 4,
  },
  card: {
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    gap: 12,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  ingredientName: {
    fontFamily: 'Montserrat-Medium',
    fontSize: 13,
    color: Colors.black,
    flex: 1,
  },
  ingredientQty: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 13,
    color: Colors.black,
  },
  seeMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingTop: 4,
  },
  seeMoreText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
    color: Colors.primary,
  },
  emptyText: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: Colors.gray500,
    lineHeight: 18,
  },
  stepBlock: {
    gap: 6,
  },
  stepTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 13,
    color: Colors.gray700,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 8,
    paddingLeft: 4,
  },
  bulletDot: {
    fontSize: 14,
    color: Colors.black,
  },
  bulletText: {
    flex: 1,
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: Colors.black,
    lineHeight: 18,
  },
  videoCard: {
    height: 175,
    borderRadius: 14,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    gap: 12,
  },
  playButton: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoHint: {
    position: 'absolute',
    bottom: 12,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 11,
    color: Colors.gray500,
  },
  actionsGroup: {
    gap: 10,
    marginTop: 4,
  },
  likeAction: {
    height: 46,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.gray300,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.white,
  },
  likeActionActive: {
    borderColor: '#FECDD3',
    backgroundColor: '#FFF1F2',
  },
  likeActionText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 15,
    color: Colors.gray500,
  },
  likeActionTextActive: {
    color: '#E11D48',
  },
  primaryAction: {
    height: 46,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryActionText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 15,
    color: Colors.white,
  },
  secondaryAction: {
    height: 46,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.gray300,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryActionText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 15,
    color: Colors.gray500,
  },
  reviewBox: {
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  ownerNotice: {
    borderColor: Colors.primaryLight,
    backgroundColor: '#FFFBF2',
  },
  ownerNote: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: Colors.gray700,
    textAlign: 'center',
    lineHeight: 18,
  },
  reviewPrompt: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 14,
    color: Colors.black,
  },
  starsInputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  reviewInputWrapper: {
    width: '100%',
    height: 46,
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewInput: {
    flex: 1,
    fontFamily: 'Montserrat-Regular',
    fontSize: 13,
    color: Colors.black,
  },
  postReviewButton: {
    width: '100%',
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginToReviewButton: {
    width: '100%',
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginToReviewText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 14,
    color: Colors.primary,
  },
  postReviewText: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 14,
    color: Colors.white,
  },
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewsList: {
    gap: 16,
  },
  reviewItem: {
    gap: 8,
  },
  reviewUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reviewAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewUser: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 13,
    color: Colors.black,
  },
  reviewStars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  reviewScore: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 11,
    color: Colors.black,
    marginLeft: 2,
  },
  reviewDate: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 11,
    color: Colors.gray500,
  },
  reviewBody: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: Colors.gray900,
    lineHeight: 18,
  },
});
