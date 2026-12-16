import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { AppTextField } from '@/components/AppTextField';
import { Colors } from '@/constants/colors';
import { fetchRecipe, updateRecipe } from '@/services/recipes';

export default function EditRecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchRecipe(id).then((recipe) => {
      setTitle(recipe.title);
      setDescription(recipe.description || '');
      setCategory(recipe.category || '');
      setIngredients(recipe.ingredients.join('\n'));
      setInstructions(recipe.instructions.join('\n'));
    }).catch((error) => Alert.alert('Could not load recipe', error.message));
  }, [id]);

  async function save() {
    if (!id || !title.trim()) return;
    setLoading(true);
    try {
      await updateRecipe(id, {
        title: title.trim(),
        description: description.trim() || null,
        category: category.trim() || null,
        ingredients: ingredients.split('\n').map((item) => item.trim()).filter(Boolean),
        instructions: instructions.split('\n').map((item) => item.trim()).filter(Boolean),
      });
      Alert.alert('Recipe updated');
      router.back();
    } catch (error) {
      Alert.alert('Update failed', error instanceof Error ? error.message : 'Unknown error.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Edit Recipe</Text>
        <AppTextField label="Recipe Name" value={title} onChangeText={setTitle} />
        <AppTextField label="Description" value={description} onChangeText={setDescription} multiline style={styles.area} />
        <AppTextField label="Category" value={category} onChangeText={setCategory} />
        <AppTextField label="Ingredients" value={ingredients} onChangeText={setIngredients} multiline style={styles.area} />
        <AppTextField label="Instructions" value={instructions} onChangeText={setInstructions} multiline style={styles.instructions} />
        <AppButton title="Save Changes" onPress={save} loading={loading} style={styles.button} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  content: { gap: 16, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  title: { fontFamily: 'Montserrat-SemiBold', fontSize: 16, marginBottom: 4 },
  area: { height: 96, textAlignVertical: 'top', paddingTop: 16 },
  instructions: { height: 140, textAlignVertical: 'top', paddingTop: 16 },
  button: { marginTop: 8 },
});
