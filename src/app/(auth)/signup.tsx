import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { Colors } from '@/constants/colors';
import { getSupabase } from '@/lib/supabase';

export const PREFERENCES_STORAGE_KEY = 'user_feed_preferences';

const CUISINE_OPTIONS = [
  'CHINESE',
  'MEXICAN',
  'JAPANESE',
  'FRENCH',
  'THAI',
  'AMERICAN',
  'GREEK',
  'MEDITERRANEAN',
];

const DIETARY_OPTIONS = [
  'VEGETARIAN',
  'VEGAN',
  'GLUTEN-FREE',
  'DAIRY-FREE',
  'NUT-FREE',
  'LOW CARB',
  'HALAL',
  'KOSHER',
];

const INGREDIENT_OPTIONS = [
  'CHICKEN',
  'FISH',
  'BEEF',
  'TOFU',
  'TEMPE',
  'AVOCADO',
  'MUSHROOMS',
  'TOMATOES',
];

type Step = 'register' | 'cuisine' | 'dietary' | 'ingredient';

export default function SignUpScreen() {
  const [step, setStep] = useState<Step>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>(['CHINESE']);
  const [selectedDietary, setSelectedDietary] = useState<string[]>(['HALAL']);
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>(['CHICKEN']);

  async function signUp() {
    if (!name.trim() || !email.trim() || password.length < 6) {
      Alert.alert('Required', 'Enter name, email, and a password of at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await getSupabase().auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: name.trim() } },
      });
      if (error) {
        Alert.alert('Sign up failed', error.message);
      } else {
        setSearchQuery('');
        setStep('cuisine');
      }
    } catch (error) {
      Alert.alert('Sign up failed', error instanceof Error ? error.message : 'Unknown error.');
    } finally {
      setLoading(false);
    }
  }

  async function finishPersonalization() {
    setLoading(true);
    try {
      const preferences = {
        cuisines: selectedCuisines,
        dietary: selectedDietary,
        ingredients: selectedIngredients,
      };
      await AsyncStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));

      const supabase = getSupabase();
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        await supabase.auth.updateUser({ data: { preferences } });
        router.replace('/(tabs)');
      } else {
        Alert.alert('Check your email', 'Confirm your email to finish registration.', [
          { text: 'OK', onPress: () => router.replace('/(auth)/login') },
        ]);
      }
    } catch {
      router.replace('/(auth)/login');
    } finally {
      setLoading(false);
    }
  }

  function toggleSelection(item: string, list: string[], setList: (next: string[]) => void) {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else {
      setList([...list, item]);
    }
  }

  const currentOptions = useMemo(() => {
    const raw =
      step === 'cuisine'
        ? CUISINE_OPTIONS
        : step === 'dietary'
          ? DIETARY_OPTIONS
          : INGREDIENT_OPTIONS;
    if (!searchQuery.trim()) return raw;
    const q = searchQuery.trim().toLowerCase();
    return raw.filter((item) => item.toLowerCase().includes(q));
  }, [step, searchQuery]);

  if (step === 'register') {
    return (
      <View style={styles.registerContainer}>
        <ScrollView
          contentContainerStyle={styles.registerScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.registerTitle}>Register your account</Text>

          <View style={styles.registerCard}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Enter your full name"
                placeholderTextColor={Colors.gray400}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="Enter your email"
                placeholderTextColor={Colors.gray400}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  placeholder="Password"
                  placeholderTextColor={Colors.gray400}
                  style={styles.passwordInput}
                />
                <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={8}>
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color={Colors.black}
                  />
                </Pressable>
              </View>
            </View>

            <Text style={styles.termsText}>
              By registering, you agree with our{'\n'}
              <Text style={styles.termsLink}>Terms & Conditions</Text> and{' '}
              <Text style={styles.termsLink}>Privacy Policy</Text>
            </Text>
          </View>
        </ScrollView>

        <View style={styles.bottomSheet}>
          <AppButton title="Register" onPress={signUp} loading={loading} />

          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>Or</Text>
            <View style={styles.orLine} />
          </View>

          <Text style={styles.loginText}>
            Already have an account?{' '}
            <Link href="/(auth)/login" style={styles.loginLink}>
              Login
            </Link>
          </Text>

          <Pressable onPress={() => router.replace('/(tabs)')} hitSlop={8}>
            <Text style={styles.guestLink}>Continue as guest</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const isCuisine = step === 'cuisine';
  const isDietary = step === 'dietary';
  const isIngredient = step === 'ingredient';

  const selectedList = isCuisine
    ? selectedCuisines
    : isDietary
      ? selectedDietary
      : selectedIngredients;
  const setSelectedList = isCuisine
    ? setSelectedCuisines
    : isDietary
      ? setSelectedDietary
      : setSelectedIngredients;

  const sectionTitle = isCuisine
    ? 'Cuisine Type:'
    : isDietary
      ? 'Dietary Restrictions:'
      : 'Favorite Ingredient:';

  const stepColor = isIngredient ? Colors.green : Colors.primary;

  return (
    <SafeAreaView style={styles.prefSafeArea}>
      <View style={styles.prefHeader}>
        {!isCuisine && (
          <Pressable
            onPress={() => {
              setSearchQuery('');
              setStep(isDietary ? 'cuisine' : 'dietary');
            }}
            style={styles.backButton}>
            <Ionicons name="arrow-back" size={20} color={Colors.black} />
          </Pressable>
        )}
        <Text style={styles.prefTitle}>Personalized Feed</Text>
      </View>

      <View style={styles.stepperContainer}>
        <View style={styles.stepperRow}>
          <View style={[styles.stepDot, { backgroundColor: stepColor }]} />
          <View
            style={[
              styles.stepLine,
              { backgroundColor: isDietary || isIngredient ? stepColor : Colors.gray200 },
            ]}
          />
          <View
            style={[
              styles.stepDot,
              { backgroundColor: isDietary || isIngredient ? stepColor : Colors.gray200 },
            ]}
          />
          <View
            style={[
              styles.stepLine,
              { backgroundColor: isIngredient ? stepColor : Colors.gray200 },
            ]}
          />
          <View
            style={[
              styles.stepDot,
              { backgroundColor: isIngredient ? stepColor : Colors.gray200 },
            ]}
          />
        </View>
        <View style={styles.stepperLabels}>
          <Text style={[styles.stepLabel, { color: stepColor }]}>Cuisine</Text>
          <Text
            style={[
              styles.stepLabel,
              { color: isDietary || isIngredient ? stepColor : Colors.gray400 },
            ]}>
            Dietary
          </Text>
          <Text
            style={[
              styles.stepLabel,
              { color: isIngredient ? stepColor : Colors.gray400 },
            ]}>
            Ingredient
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.prefScroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionTitle}>{sectionTitle}</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color={Colors.black} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search"
            placeholderTextColor={Colors.gray400}
            style={styles.searchInput}
          />
        </View>

        <Text style={styles.popularLabel}>Most Popular</Text>

        <View style={styles.grid}>
          {currentOptions.map((item) => {
            const selected = selectedList.includes(item);
            return (
              <Pressable
                key={item}
                onPress={() => toggleSelection(item, selectedList, setSelectedList)}
                style={[styles.optionChip, selected && styles.optionChipSelected]}>
                <Text
                  style={[styles.optionText, selected && styles.optionTextSelected]}
                  numberOfLines={1}>
                  {item}
                </Text>
                {selected && (
                  <Ionicons name="checkmark-circle" size={18} color={Colors.white} />
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.prefFooter}>
        {isIngredient ? (
          <AppButton
            title="Start Recipe Exploring!"
            onPress={finishPersonalization}
            loading={loading}
          />
        ) : (
          <View style={styles.footerButtons}>
            <AppButton
              title="Next"
              onPress={() => {
                setSearchQuery('');
                setStep(isCuisine ? 'dietary' : 'ingredient');
              }}
            />
            <Pressable
              onPress={finishPersonalization}
              style={({ pressed }) => [styles.skipButton, pressed && { opacity: 0.7 }]}>
              <Text style={styles.skipText}>Skip</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  registerContainer: {
    flex: 1,
    backgroundColor: '#43413E',
  },
  registerScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 24,
  },
  registerTitle: {
    color: Colors.white,
    fontFamily: 'Montserrat-Bold',
    fontSize: 26,
    textAlign: 'center',
    marginBottom: 24,
  },
  registerCard: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    padding: 22,
    gap: 16,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    color: Colors.black,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 13,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontFamily: 'Montserrat-Regular',
    fontSize: 14,
    color: Colors.black,
  },
  passwordWrapper: {
    height: 48,
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    fontFamily: 'Montserrat-Regular',
    fontSize: 14,
    color: Colors.black,
  },
  termsText: {
    textAlign: 'center',
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
    lineHeight: 18,
    color: Colors.black,
    marginTop: 4,
  },
  termsLink: {
    color: Colors.primary,
    fontFamily: 'Montserrat-Bold',
  },
  bottomSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 16,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.gray200,
  },
  orText: {
    color: Colors.gray700,
    fontFamily: 'Montserrat-Medium',
    fontSize: 13,
  },
  loginText: {
    textAlign: 'center',
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 14,
    color: Colors.black,
  },
  loginLink: {
    color: Colors.primary,
    fontFamily: 'Montserrat-Bold',
  },
  guestLink: {
    textAlign: 'center',
    color: Colors.gray500,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 13,
  },
  prefSafeArea: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  prefHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 14,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefTitle: {
    color: Colors.black,
    fontFamily: 'Montserrat-Bold',
    fontSize: 20,
  },
  stepperContainer: {
    paddingHorizontal: 44,
    paddingVertical: 14,
    gap: 6,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 6,
  },
  stepperLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: -12,
  },
  stepLabel: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 11,
  },
  prefScroll: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  sectionTitle: {
    color: Colors.primary,
    fontFamily: 'Montserrat-Bold',
    fontSize: 18,
    marginBottom: 14,
  },
  searchBox: {
    height: 48,
    borderWidth: 1,
    borderColor: Colors.gray300,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Montserrat-Regular',
    fontSize: 14,
    color: Colors.black,
  },
  popularLabel: {
    color: Colors.gray700,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 13,
    marginBottom: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  optionChip: {
    width: '48%',
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    backgroundColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  optionChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  optionText: {
    color: Colors.black,
    fontFamily: 'Montserrat-Bold',
    fontSize: 12,
  },
  optionTextSelected: {
    color: Colors.white,
  },
  prefFooter: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 8,
  },
  footerButtons: {
    gap: 12,
  },
  skipButton: {
    height: 46,
    borderRadius: 38,
    borderWidth: 1.5,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  skipText: {
    color: Colors.gray400,
    fontFamily: 'Montserrat-Bold',
    fontSize: 17,
  },
});
