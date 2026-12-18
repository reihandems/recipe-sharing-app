import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { errorMessage } from '@/lib/errors';
import { deleteRecipe } from '@/services/recipes';
import { Recipe } from '@/types/recipe';

type Props = {
  recipe: Recipe;
  onDeleted?: (id: string) => void;
};

export function RecipeActions({ recipe, onDeleted }: Props) {
  const [deleting, setDeleting] = useState(false);

  function confirmDelete() {
    Alert.alert('Delete recipe?', `"${recipe.title}" will be permanently deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeleting(true);
          try {
            await deleteRecipe(recipe.id);
            onDeleted?.(recipe.id);
          } catch (error) {
            Alert.alert('Delete failed', errorMessage(error, 'Could not delete this recipe.'));
          } finally {
            setDeleting(false);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.row}>
      <Pressable
        disabled={deleting}
        onPress={() =>
          router.push({ pathname: '/recipe/edit/[id]', params: { id: recipe.id } })
        }
        style={styles.action}>
        <Ionicons name="pencil" size={13} color={Colors.primary} />
        <Text style={styles.editText}>Edit</Text>
      </Pressable>

      <Pressable
        disabled={deleting}
        onPress={confirmDelete}
        style={[styles.action, styles.deleteAction]}>
        {deleting ? (
          <ActivityIndicator size="small" color="#E11D48" />
        ) : (
          <Ionicons name="trash-outline" size={14} color="#E11D48" />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  action: {
    flex: 1,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.gray200,
    backgroundColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  deleteAction: {
    flex: 0,
    width: 40,
    borderColor: '#FECDD3',
    backgroundColor: '#FFF1F2',
  },
  editText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 11,
    color: Colors.primary,
  },
});
