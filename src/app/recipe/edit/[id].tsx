import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { AppTextField } from '@/components/AppTextField';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { errorMessage } from '@/lib/errors';
import { fetchRecipe, updateRecipe } from '@/services/recipes';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'] as const;
type Difficulty = (typeof DIFFICULTIES)[number];

function toPositiveInt(value: string) {
  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function toNonNegativeInt(value: string) {
  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export default function EditRecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [prepTime, setPrepTime] = useState('');
  const [cookTime, setCookTime] = useState('');
  const [servings, setServings] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [ingredients, setIngredients] = useState('');
  const [instructions, setInstructions] = useState('');
  const [loadingRecipe, setLoadingRecipe] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;

    let active = true;
    fetchRecipe(id)
      .then((recipe) => {
        if (!active) return;

        if (!user || recipe.user_id !== user.id) {
          Alert.alert(
            'Not allowed',
            user ? 'You can only edit your own recipes.' : 'Log in to edit your recipes.',
          );
          router.back();
          return;
        }

        setTitle(recipe.title);
        setDescription(recipe.description || '');
        setCategory(recipe.category || '');
        setPrepTime(recipe.prep_time != null ? String(recipe.prep_time) : '');
        setCookTime(recipe.cook_time != null ? String(recipe.cook_time) : '');
        setServings(recipe.servings != null ? String(recipe.servings) : '');
        setDifficulty(recipe.difficulty || 'Easy');
        setIngredients(recipe.ingredients.join('\n'));
        setInstructions(recipe.instructions.join('\n'));
      })
      .catch((error) => {
        Alert.alert('Could not load recipe', errorMessage(error, 'Unknown error.'));
        router.back();
      })
      .finally(() => {
        if (active) setLoadingRecipe(false);
      });

    return () => {
      active = false;
    };
  }, [id, user]);

  async function save() {
    if (!id) return;
    if (!title.trim()) {
      Alert.alert('Recipe name required', 'Please enter a recipe name.');
      return;
    }

    setSaving(true);
    try {
      await updateRecipe(id, {
        title: title.trim(),
        description: description.trim() || null,
        category: category.trim() || null,
        prep_time: toNonNegativeInt(prepTime),
        cook_time: toNonNegativeInt(cookTime),
        servings: toPositiveInt(servings),
        difficulty,
        ingredients: ingredients
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
        instructions: instructions
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
      });
      Alert.alert('Recipe updated');
      router.back();
    } catch (error) {
      Alert.alert('Update failed', errorMessage(error, 'Unknown error.'));
    } finally {
      setSaving(false);
    }
  }

  if (loadingRecipe) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={Colors.primary} style={styles.loading} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Edit Recipe</Text>
        <AppTextField label="Recipe Name" value={title} onChangeText={setTitle} />
        <AppTextField
          label="Description"
          value={description}
          onChangeText={setDescription}
          multiline
          style={styles.area}
        />
        <AppTextField label="Category" value={category} onChangeText={setCategory} />

        <View style={styles.row}>
          <View style={styles.rowField}>
            <AppTextField
              label="Prep (min)"
              value={prepTime}
              onChangeText={setPrepTime}
              keyboardType="number-pad"
            />
          </View>
          <View style={styles.rowField}>
            <AppTextField
              label="Cook (min)"
              value={cookTime}
              onChangeText={setCookTime}
              keyboardType="number-pad"
            />
          </View>
          <View style={styles.rowField}>
            <AppTextField
              label="Servings"
              value={servings}
              onChangeText={setServings}
              keyboardType="number-pad"
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Difficulty</Text>
          <View style={styles.difficultyRow}>
            {DIFFICULTIES.map((level) => {
              const active = difficulty === level;
              return (
                <Pressable
                  key={level}
                  onPress={() => setDifficulty(level)}
                  style={[styles.difficultyChip, active && styles.difficultyChipActive]}>
                  <Text
                    style={[styles.difficultyText, active && styles.difficultyTextActive]}>
                    {level}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <AppTextField
          label="Ingredients (one per line)"
          value={ingredients}
          onChangeText={setIngredients}
          multiline
          style={styles.area}
        />
        <AppTextField
          label="Instructions (one step per line)"
          value={instructions}
          onChangeText={setInstructions}
          multiline
          style={styles.instructions}
        />
        <AppButton title="Save Changes" onPress={save} loading={saving} style={styles.button} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  content: { gap: 16, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  loading: { flex: 1 },
  title: { fontFamily: 'Montserrat-SemiBold', fontSize: 16, marginBottom: 4 },
  area: { height: 96, textAlignVertical: 'top', paddingTop: 16 },
  instructions: { height: 140, textAlignVertical: 'top', paddingTop: 16 },
  button: { marginTop: 8 },
  row: { flexDirection: 'row', gap: 10 },
  rowField: { flex: 1 },
  fieldGroup: { gap: 8 },
  label: { color: Colors.black, fontFamily: 'Montserrat-SemiBold', fontSize: 12 },
  difficultyRow: { flexDirection: 'row', gap: 8 },
  difficultyChip: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  difficultyChipActive: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF9EF',
  },
  difficultyText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
    color: Colors.gray500,
  },
  difficultyTextActive: { color: Colors.primary },
});
