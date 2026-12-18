import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Image,
  LayoutAnimation,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { AuthGate } from '@/components/AuthGate';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { createRecipe } from '@/services/recipes';
import { pickRecipeImage, uploadRecipeImage } from '@/services/storage';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type IngredientItem = { id: string; name: string; qty: string };
type InstructionItem = { id: string; text: string };

const CATEGORY_SUBS: Record<string, string[]> = {
  'Cuisine Types': ['Asian', 'Indonesian', 'Japanese', 'Western', 'Italian', 'Mexican', 'Oriental'],
  'Meal Types': ['Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snack', 'Appetizer'],
  'Diet Preferences': ['Halal', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Low Carb', 'Dairy-Free'],
  'Cooking Method': ['Stir-Fry', 'Boil', 'Grill', 'Bake', 'Steam', 'Deep Fry'],
  Occasions: ['Daily Meal', 'Party', 'Weekend', 'Ramadan', 'Family Gathering'],
  Ingredients: ['Chicken', 'Beef', 'Seafood', 'Noodle', 'Rice', 'Vegetables'],
  'Skill Level': ['Beginner', 'Intermediate', 'Advanced'],
};

const CATEGORY_GROUPS = Object.keys(CATEGORY_SUBS);

export default function CreateRecipeScreen() {
  const { user } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [prepTime, setPrepTime] = useState('');
  const [cookTime, setCookTime] = useState('');
  const [servings, setServings] = useState('');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Easy');

  const [ingredients, setIngredients] = useState<IngredientItem[]>([
    { id: 'i1', name: '', qty: '' },
  ]);
  const [instructions, setInstructions] = useState<InstructionItem[]>([
    { id: 's1', text: '' },
    { id: 's2', text: '' },
  ]);

  const [videoSelected, setVideoSelected] = useState(false);
  const [isEditingHowTo, setIsEditingHowTo] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragY = useRef(new Animated.Value(0)).current;
  const dragLift = useRef(new Animated.Value(0)).current;
  const [categorySearch, setCategorySearch] = useState('');
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    'Asian',
    'Japanese',
    'Noodle',
  ]);
  const [loading, setLoading] = useState(false);

  const filteredCategoryGroups = useMemo(() => {
    if (!categorySearch.trim()) return CATEGORY_GROUPS;
    const q = categorySearch.trim().toLowerCase();
    return CATEGORY_GROUPS.filter((c) => c.toLowerCase().includes(q));
  }, [categorySearch]);

  async function chooseImage() {
    try {
      const asset = await pickRecipeImage();
      if (asset) setImageUri(asset.uri);
    } catch (error) {
      Alert.alert('Image', error instanceof Error ? error.message : 'Could not open gallery.');
    }
  }

  function addIngredient() {
    setIngredients((prev) => [...prev, { id: String(Date.now()), name: '', qty: '' }]);
  }

  function removeIngredient(id: string) {
    setIngredients((prev) => prev.filter((item) => item.id !== id));
  }

  function moveInstruction(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= instructions.length) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setInstructions((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  }

  function updateIngredient(id: string, field: 'name' | 'qty', value: string) {
    setIngredients((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  }

  function addInstruction() {
    setInstructions((prev) => [...prev, { id: String(Date.now()), text: '' }]);
  }

  function updateInstruction(id: string, value: string) {
    setInstructions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, text: value } : item)),
    );
  }

  function toggleCategoryGroup(group: string) {
    setSelectedCategories((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group],
    );
  }

  async function submit() {
    const finalTitle = title.trim();
    const finalIngredients = ingredients
      .map((i) => (i.qty.trim() ? `${i.name.trim()} (${i.qty.trim()})` : i.name.trim()))
      .filter(Boolean);
    const finalInstructions = instructions.map((s) => s.text.trim()).filter(Boolean);

    if (!finalTitle) {
      Alert.alert('Recipe name required', 'Please enter a name for your recipe.');
      setStep(1);
      return;
    }
    if (!finalIngredients.length) {
      Alert.alert('Ingredients required', 'Add at least one ingredient.');
      setStep(2);
      return;
    }
    if (!finalInstructions.length) {
      Alert.alert('Instructions required', 'Add at least one instruction step.');
      setStep(2);
      return;
    }

    const prep = Number.parseInt(prepTime, 10);
    const cook = Number.parseInt(cookTime, 10);
    const servingCount = Number.parseInt(servings, 10);

    setLoading(true);
    try {
      let imageUrl: string | null = null;
      if (imageUri) imageUrl = await uploadRecipeImage(imageUri);

      const recipe = await createRecipe({
        title: finalTitle,
        description: description.trim() || null,
        image_url: imageUrl,
        prep_time: Number.isFinite(prep) ? prep : null,
        cook_time: Number.isFinite(cook) ? cook : null,
        servings: Number.isFinite(servingCount) ? servingCount : null,
        category: selectedCategories.join(', ') || null,
        difficulty,
        ingredients: finalIngredients,
        instructions: finalInstructions,
      });
      Alert.alert('Recipe created', 'Your recipe has been published.');
      router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : typeof error === 'object' && error !== null && 'message' in error
            ? String((error as { message: unknown }).message)
            : 'Unknown error.';
      Alert.alert('Could not create recipe', message);
    } finally {
      setLoading(false);
    }
  }

  const stepperColor = step === 5 ? Colors.green : Colors.primary;

  if (!user) {
    return (
      <AuthGate
        icon="restaurant-outline"
        title="Share your own recipe"
        message="Log in or create an account to upload a recipe and inspire other home cooks."
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        {step > 1 && (
          <Pressable
            onPress={() => setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4 | 5)}
            style={styles.backButton}>
            <Ionicons name="arrow-back" size={18} color={Colors.black} />
          </Pressable>
        )}
        <Text style={styles.headerTitle}>
          {step === 5 ? 'Review' : 'Create New Recipe'}
        </Text>
      </View>

      {/* 5-Step Stepper */}
      <View style={styles.stepperRow}>
        {[1, 2, 3, 4, 5].map((num, idx) => {
          const active = num <= step;
          return (
            <View key={num} style={styles.stepperItem}>
              <View
                style={[
                  styles.stepCircle,
                  { backgroundColor: active ? stepperColor : Colors.gray200 },
                ]}>
                <Text style={[styles.stepNumber, active && { color: Colors.white }]}>{num}</Text>
              </View>
              {idx < 4 && (
                <View
                  style={[
                    styles.stepLine,
                    { backgroundColor: num < step ? stepperColor : Colors.gray200 },
                  ]}
                />
              )}
            </View>
          );
        })}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}>
        {/* Top Image Area */}
        {step === 1 ? (
          <Pressable onPress={chooseImage} style={styles.uploadBox}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            ) : (
              <View style={styles.uploadInner}>
                <Ionicons name="cloud-upload-outline" size={28} color={Colors.black} />
                <Text style={styles.uploadTitle}>Upload Image</Text>
                <Text style={styles.uploadHint}>(You can upload up to 5 images)</Text>
              </View>
            )}
          </Pressable>
        ) : (
          <Pressable onPress={chooseImage} style={styles.bannerPreview}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            ) : (
              <Ionicons name="restaurant-outline" size={44} color={Colors.gray400} />
            )}
          </Pressable>
        )}

        {/* Step Content */}
        {step === 1 && (
          <View style={styles.sheet}>
            <View style={styles.handleBar} />
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Recipe Name</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Chicken Ramen"
                placeholderTextColor={Colors.gray400}
                style={styles.input}
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Enter the detail of your recipe"
                placeholderTextColor={Colors.gray400}
                multiline
                style={[styles.input, styles.textArea]}
              />
            </View>
            <View style={styles.inlineFields}>
              <View style={styles.inlineField}>
                <Text style={styles.label}>Prep (min)</Text>
                <TextInput
                  value={prepTime}
                  onChangeText={setPrepTime}
                  placeholder="15"
                  placeholderTextColor={Colors.gray400}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
              <View style={styles.inlineField}>
                <Text style={styles.label}>Cook (min)</Text>
                <TextInput
                  value={cookTime}
                  onChangeText={setCookTime}
                  placeholder="30"
                  placeholderTextColor={Colors.gray400}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
              <View style={styles.inlineField}>
                <Text style={styles.label}>Servings</Text>
                <TextInput
                  value={servings}
                  onChangeText={setServings}
                  placeholder="2"
                  placeholderTextColor={Colors.gray400}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Difficulty</Text>
              <View style={styles.difficultyRow}>
                {(['Easy', 'Medium', 'Hard'] as const).map((level) => {
                  const active = difficulty === level;
                  return (
                    <Pressable
                      key={level}
                      onPress={() => setDifficulty(level)}
                      style={[styles.difficultyChip, active && styles.difficultyChipActive]}>
                      <Text
                        style={[
                          styles.difficultyText,
                          active && styles.difficultyTextActive,
                        ]}>
                        {level}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <AppButton title="Continue" onPress={() => setStep(2)} />
          </View>
        )}

        {step === 2 && (
          <View style={styles.sheet}>
            <View style={styles.handleBar} />
            <Text style={styles.label}>Ingredients</Text>
            {ingredients.map((item, idx) => (
              <View key={item.id} style={styles.ingredientRow}>
                <TextInput
                  value={item.name}
                  onChangeText={(v) => updateIngredient(item.id, 'name', v)}
                  placeholder="Enter an ingredients"
                  placeholderTextColor={Colors.gray400}
                  style={[styles.input, { flex: 1.4 }]}
                />
                <TextInput
                  value={item.qty}
                  onChangeText={(v) => updateIngredient(item.id, 'qty', v)}
                  placeholder="Quantity"
                  placeholderTextColor={Colors.gray400}
                  style={[styles.input, { flex: 1 }]}
                />
                {ingredients.length > 1 && idx > 0 && (
                  <Pressable
                    onPress={() => removeIngredient(item.id)}
                    style={styles.trashButton}>
                    <Ionicons name="trash-outline" size={18} color="#E11D48" />
                  </Pressable>
                )}
              </View>
            ))}
            <Pressable onPress={addIngredient} style={styles.dashedAddButton}>
              <Ionicons name="add" size={18} color={Colors.gray700} />
              <Text style={styles.dashedAddText}>Add new ingredients</Text>
            </Pressable>

            <View style={styles.howtoHeader}>
              <Text style={styles.label}>How-to</Text>
              <Pressable
                onPress={() => {
                  setIsEditingHowTo((prev) => !prev);
                  setDraggingId(null);
                }}>
                <Text style={styles.editLink}>{isEditingHowTo ? 'Done' : 'Edit'}</Text>
              </Pressable>
            </View>
            {instructions.map((item, idx) => {
              const isDragging = draggingId === item.id;
              const panResponder = PanResponder.create({
                onStartShouldSetPanResponder: () => isEditingHowTo,
                onMoveShouldSetPanResponder: () => isEditingHowTo,
                onPanResponderGrant: () => {
                  setDraggingId(item.id);
                  dragY.setValue(0);
                  dragLift.setValue(0);
                  Animated.timing(dragLift, {
                    toValue: 1,
                    duration: 160,
                    useNativeDriver: true,
                  }).start();
                },
                onPanResponderMove: (_, gesture) => {
                  dragY.setValue(gesture.dy);
                  if (gesture.dy > 52 && idx < instructions.length - 1) {
                    moveInstruction(idx, 1);
                    dragY.setValue(0);
                  } else if (gesture.dy < -52 && idx > 0) {
                    moveInstruction(idx, -1);
                    dragY.setValue(0);
                  }
                },
                onPanResponderRelease: () => {
                  Animated.parallel([
                    Animated.spring(dragY, {
                      toValue: 0,
                      useNativeDriver: true,
                      bounciness: 0,
                      speed: 20,
                    }),
                    Animated.timing(dragLift, {
                      toValue: 0,
                      duration: 140,
                      useNativeDriver: true,
                    }),
                  ]).start(() =>
                    setDraggingId((current) => (current === item.id ? null : current)),
                  );
                },
                onPanResponderTerminate: () => {
                  Animated.parallel([
                    Animated.spring(dragY, {
                      toValue: 0,
                      useNativeDriver: true,
                      bounciness: 0,
                      speed: 20,
                    }),
                    Animated.timing(dragLift, {
                      toValue: 0,
                      duration: 140,
                      useNativeDriver: true,
                    }),
                  ]).start(() =>
                    setDraggingId((current) => (current === item.id ? null : current)),
                  );
                },
              });

              return (
                <Animated.View
                  key={item.id}
                  style={[
                    styles.instructionRow,
                    isDragging && styles.instructionRowDragging,
                    isDragging && { transform: [{ translateY: dragY }, { scale: 1.03 }] },
                  ]}>
                  {isDragging && (
                    <Animated.View
                      pointerEvents="none"
                      style={[styles.instructionShadow, { opacity: dragLift }]}
                    />
                  )}
                  <View
                    {...(isEditingHowTo ? panResponder.panHandlers : {})}
                    style={[styles.gripBox, isDragging && styles.gripBoxActive]}>
                    <Ionicons
                      name="apps"
                      size={18}
                      color={isDragging ? Colors.primary : Colors.gray500}
                    />
                  </View>
                  <TextInput
                    value={item.text}
                    onChangeText={(v) => updateInstruction(item.id, v)}
                    placeholder="Enter instructions"
                    placeholderTextColor={Colors.gray400}
                    style={[styles.input, { flex: 1 }]}
                  />
                </Animated.View>
              );
            })}
            <Pressable onPress={addInstruction} style={styles.dashedAddButton}>
              <Ionicons name="add" size={18} color={Colors.gray700} />
              <Text style={styles.dashedAddText}>Add new instructions</Text>
            </Pressable>

            <AppButton title="Continue" onPress={() => setStep(3)} />
          </View>
        )}

        {step === 3 && (
          <View style={styles.sheet}>
            <View style={styles.handleBar} />
            <Text style={styles.label}>Video (Optional)</Text>
            <Pressable
              onPress={() => setVideoSelected((prev) => !prev)}
              style={styles.uploadBox}>
              <View style={styles.uploadInner}>
                <Ionicons
                  name={videoSelected ? 'checkmark-circle' : 'videocam'}
                  size={28}
                  color={videoSelected ? Colors.green : Colors.black}
                />
                <Text style={styles.uploadTitle}>
                  {videoSelected ? 'Video Selected' : 'Upload Video'}
                </Text>
                <Text style={styles.uploadHint}>(You video size limit is 1 GB)</Text>
              </View>
            </Pressable>
            <AppButton title="Continue" onPress={() => setStep(4)} />
          </View>
        )}

        {step === 4 && (
          <View style={styles.sheet}>
            <View style={styles.handleBar} />
            <Text style={styles.label}>Categories</Text>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color={Colors.gray500} />
              <TextInput
                value={categorySearch}
                onChangeText={setCategorySearch}
                placeholder="Search Categories"
                placeholderTextColor={Colors.gray400}
                style={styles.searchInput}
              />
            </View>
            <View style={styles.categoryList}>
              {filteredCategoryGroups.map((group) => {
                const isExpanded = expandedGroup === group;
                const subs = CATEGORY_SUBS[group] ?? [];
                return (
                  <View key={group} style={styles.categoryGroupWrapper}>
                    <Pressable
                      onPress={() => setExpandedGroup(isExpanded ? null : group)}
                      style={[styles.categoryRow, isExpanded && styles.categoryRowActive]}>
                      <Text style={styles.categoryRowText}>{group}</Text>
                      <Ionicons
                        name={isExpanded ? 'chevron-down' : 'chevron-forward'}
                        size={18}
                        color={isExpanded ? Colors.primary : Colors.black}
                      />
                    </Pressable>
                    {isExpanded && (
                      <View style={styles.subCategoriesWrap}>
                        {subs.map((sub) => {
                          const selected = selectedCategories.includes(sub);
                          return (
                            <Pressable
                              key={sub}
                              onPress={() => toggleCategoryGroup(sub)}
                              style={[styles.subChip, selected && styles.subChipSelected]}>
                              <Text
                                style={[
                                  styles.subChipText,
                                  selected && styles.subChipTextSelected,
                                ]}>
                                {sub}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
            <AppButton title="Continue" onPress={() => setStep(5)} />
          </View>
        )}

        {step === 5 && (
          <View style={styles.reviewContainer}>
            <View style={styles.reviewCard}>
              <Text style={styles.reviewMetaLabel}>Recipe Name</Text>
              <Text style={styles.reviewTitle}>{title.trim()}</Text>
              {(prepTime || cookTime) && (
                <>
                  <Text style={styles.reviewMetaLabel}>Estimated Time</Text>
                  <Text style={styles.reviewTime}>
                    {`${(Number.parseInt(prepTime, 10) || 0) + (Number.parseInt(cookTime, 10) || 0)} Minutes`}
                  </Text>
                </>
              )}
              {servings ? (
                <>
                  <Text style={styles.reviewMetaLabel}>Servings</Text>
                  <Text style={styles.reviewTime}>{servings}</Text>
                </>
              ) : null}
            </View>

            <View style={styles.reviewCard}>
              <Text style={styles.reviewSectionTitle}>Ingredients</Text>
              {ingredients
                .filter((i) => i.name.trim())
                .map((i) => (
                  <View key={i.id} style={styles.reviewIngredientRow}>
                    <Text style={styles.reviewIngredientName}>{i.name}</Text>
                    <Text style={styles.reviewIngredientQty}>{i.qty}</Text>
                  </View>
                ))}
            </View>

            <View style={styles.reviewCard}>
              <Text style={styles.reviewSectionTitle}>How-to</Text>
              {instructions
                .filter((s) => s.text.trim())
                .map((s, idx) => (
                  <Text key={s.id} style={styles.reviewStepText}>
                    • {idx + 1}. {s.text}
                  </Text>
                ))}
            </View>

            <View style={styles.reviewCard}>
              <Text style={styles.reviewSectionTitle}>Categories</Text>
              <View style={styles.reviewTags}>
                {selectedCategories.map((cat) => (
                  <View key={cat} style={styles.reviewTagPill}>
                    <Text style={styles.reviewTagText}>{cat}</Text>
                  </View>
                ))}
              </View>
            </View>

            <AppButton title="Finish" onPress={submit} loading={loading} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 20,
    color: Colors.black,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 12,
  },
  stepperItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 11,
    color: Colors.gray500,
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 4,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  uploadBox: {
    marginHorizontal: 18,
    height: 180,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.gray400,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 16,
  },
  bannerPreview: {
    marginHorizontal: 18,
    height: 165,
    borderRadius: 16,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 16,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  uploadInner: {
    alignItems: 'center',
    gap: 6,
  },
  uploadTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 15,
    color: Colors.black,
  },
  uploadHint: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: Colors.gray500,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 12,
    gap: 14,
  },
  handleBar: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gray200,
    alignSelf: 'center',
    marginBottom: 4,
  },
  fieldGroup: { gap: 8 },
  inlineFields: {
    flexDirection: 'row',
    gap: 10,
  },
  inlineField: {
    flex: 1,
    gap: 8,
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: 10,
  },
  difficultyChip: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  difficultyChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  difficultyText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
    color: Colors.gray700,
  },
  difficultyTextActive: {
    color: Colors.white,
  },
  label: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 14,
    color: Colors.black,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontFamily: 'Montserrat-Regular',
    fontSize: 13,
    color: Colors.black,
  },
  textArea: {
    height: 100,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  trashButton: {
    width: 40,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECDD3',
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashedAddButton: {
    height: 46,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.gray400,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dashedAddText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 13,
    color: Colors.gray700,
  },
  howtoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  editLink: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 13,
    color: Colors.primary,
  },
  instructionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  instructionRowDragging: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    zIndex: 2,
  },
  instructionShadow: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 12,
    backgroundColor: Colors.white,
    boxShadow:
      '0px 2px 6px rgba(0, 0, 0, 0.06), 0px 10px 24px rgba(0, 0, 0, 0.10)',
  },
  gripBox: {
    width: 40,
    height: 48,
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gripBoxActive: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF9EF',
  },
  searchBox: {
    height: 46,
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Montserrat-Regular',
    fontSize: 13,
    color: Colors.black,
  },
  categoryList: {
    gap: 10,
  },
  categoryGroupWrapper: {
    gap: 8,
  },
  subCategoriesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  subChip: {
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: Colors.white,
  },
  subChipSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  subChipText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
    color: Colors.black,
  },
  subChipTextSelected: {
    color: Colors.white,
  },
  categoryRow: {
    height: 48,
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryRowActive: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF9EF',
  },
  categoryRowText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 13,
    color: Colors.black,
  },
  reviewContainer: {
    paddingHorizontal: 18,
    gap: 14,
  },
  reviewCard: {
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  reviewMetaLabel: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: Colors.gray500,
  },
  reviewTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 20,
    color: Colors.black,
    marginBottom: 4,
  },
  reviewTime: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 14,
    color: Colors.black,
  },
  reviewSectionTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 15,
    color: Colors.black,
  },
  reviewIngredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  reviewIngredientName: {
    fontFamily: 'Montserrat-Medium',
    fontSize: 13,
    color: Colors.black,
  },
  reviewIngredientQty: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 13,
    color: Colors.black,
  },
  reviewStepText: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: Colors.gray900,
    lineHeight: 18,
  },
  reviewTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  reviewTagPill: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  reviewTagText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 11,
    color: Colors.primary,
  },
});
