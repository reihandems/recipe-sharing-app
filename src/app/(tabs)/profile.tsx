import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { AppButton } from '@/components/AppButton';
import { AuthGate } from '@/components/AuthGate';
import { RecipeActions } from '@/components/RecipeActions';
import { RecipeCard } from '@/components/RecipeCard';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { errorMessage } from '@/lib/errors';
import { fetchMyRecipes } from '@/services/recipes';
import { Recipe } from '@/types/recipe';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      setRecipes(await fetchMyRecipes(user.id));
    } catch (error) {
      setLoadError(errorMessage(error, 'Could not load your recipes.'));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!user) {
    return (
      <AuthGate
        icon="person-circle-outline"
        title="Your profile"
        message="Log in or create an account to manage your recipes and profile."
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.name}>{user?.user_metadata?.full_name || 'Recipe Lover'}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        <Text style={styles.section}>My Recipes</Text>
        {loading ? (
          <ActivityIndicator color={Colors.primary} />
        ) : loadError ? (
          <View style={styles.error}>
            <Text style={styles.errorText}>{loadError}</Text>
            <Text onPress={load} style={styles.retry}>Tap to retry</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {recipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
                actions={
                  <RecipeActions
                    recipe={recipe}
                    onDeleted={(id) =>
                      setRecipes((prev) => prev.filter((item) => item.id !== id))
                    }
                  />
                }
              />
            ))}
          </View>
        )}
        <AppButton title="Sign Out" variant="outline" onPress={signOut} style={styles.signOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  profile: { alignItems: 'center', marginBottom: 24 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  name: { marginTop: 10, fontFamily: 'Montserrat-Bold', fontSize: 16 },
  email: { marginTop: 4, color: Colors.gray500, fontFamily: 'Montserrat-Regular', fontSize: 12 },
  section: { fontFamily: 'Montserrat-SemiBold', fontSize: 16, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 },
  signOut: { marginTop: 32 },
  error: { gap: 8, marginTop: 8 },
  errorText: { color: Colors.gray700, fontFamily: 'Montserrat-Regular', fontSize: 12 },
  retry: { color: Colors.primary, fontFamily: 'Montserrat-SemiBold', fontSize: 12 },
});
