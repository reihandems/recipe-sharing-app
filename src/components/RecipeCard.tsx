import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/constants/colors';
import { Recipe } from '@/types/recipe';

type Props = {
  recipe: Recipe;
  onPress: () => void;
  actions?: ReactNode;
};

export function RecipeCard({ recipe, onPress, actions }: Props) {
  return (
    <View style={styles.card}>
      <Pressable onPress={onPress} style={styles.pressable}>
        <View style={styles.imageWrap}>
          {recipe.image_url ? (
            <Image source={{ uri: recipe.image_url }} style={styles.image} contentFit="cover" />
          ) : (
            <View style={styles.placeholder}>
              <Ionicons name="restaurant-outline" size={28} color={Colors.primary} />
            </View>
          )}
        </View>
        <View style={styles.info}>
          <Text numberOfLines={1} style={styles.title}>{recipe.title}</Text>
          <View style={styles.meta}>
            <Ionicons name="star" size={12} color={Colors.primary} />
            <Text style={styles.metaText}>
              {recipe.rating_average?.toFixed(1) || '0'} | {recipe.rating_count || 0} reviews
            </Text>
          </View>
        </View>
      </Pressable>
      {actions}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '48.25%', gap: 6 },
  pressable: { gap: 8 },
  imageWrap: { height: 120, borderRadius: 4, overflow: 'hidden', backgroundColor: '#C3C3C3' },
  image: { width: '100%', height: '100%' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight },
  info: { gap: 4 },
  title: { height: 24, color: Colors.black, fontFamily: 'Montserrat-SemiBold', fontSize: 12 },
  meta: { height: 12, flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: Colors.gray400, fontFamily: 'Montserrat-Medium', fontSize: 8 },
});
