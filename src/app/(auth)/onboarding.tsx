import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';

const RECIPE_PILLS = [
  { flag: '🇮🇩', name: 'Nasi Goreng', align: 'flex-start' as const },
  { flag: '🇮🇹', name: 'Pizza', align: 'flex-end' as const },
  { flag: '🇫🇷', name: 'Crème Brûlée', align: 'flex-start' as const },
  { flag: '🇹🇭', name: 'Pad Thai', align: 'flex-end' as const },
  { flag: '🇯🇵', name: 'Sushi', align: 'flex-start' as const },
  { flag: '🇮🇳', name: 'Gulab Jamun', align: 'flex-end' as const },
  { flag: '🇵🇹', name: 'Pastel de Nata', align: 'flex-start' as const },
];

export default function OnboardingScreen() {
  const { markOnboardingSeen } = useAuth();
  // step 0 = welcome ("Explore, Cook, Share."), steps 1..4 = "What's Inside?"
  const [step, setStep] = useState(0);

  const completeOnboarding = async (target: '/(tabs)' | '/(auth)/login' | '/(auth)/signup') => {
    try {
      await markOnboardingSeen();
    } finally {
      router.replace(target);
    }
  };

  if (step === 0) {
    return (
      <View style={styles.welcomeContainer}>
        <View style={styles.welcomeHero}>
          <Text style={styles.welcomeTitle}>Explore,{'\n'}Cook,{'\n'}Share.</Text>
        </View>

        <View style={styles.welcomeSheet}>
          <AppButton title="Get Started" onPress={() => setStep(1)} />

          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>Or</Text>
            <View style={styles.orLine} />
          </View>

          <View style={styles.loginRow}>
            <Text style={styles.loginPrompt}>Already have an account? </Text>
            <Pressable onPress={() => completeOnboarding('/(auth)/login')}>
              <Text style={styles.loginLink}>Login</Text>
            </Pressable>
          </View>

          <Pressable onPress={() => completeOnboarding('/(tabs)')} hitSlop={8}>
            <Text style={styles.skipLink}>Skip for now</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const featureIndex = step - 1; // 0..3
  const isLastStep = step === 4;

  const subtitles = [
    '1. Browse thousands of recipe',
    '2. Personalized your feed',
    '3. Save your favorite recipe',
    '4. Share with friends!',
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>What’s Inside?</Text>
        <View style={styles.headerDivider} />
        <Text style={styles.subtitle}>{subtitles[featureIndex]}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}>
        {step === 1 && (
          <View style={styles.pillsContainer}>
            {RECIPE_PILLS.map((item) => (
              <View key={item.name} style={[styles.pillRow, { justifyContent: item.align }]}>
                <View style={styles.recipePill}>
                  <Text style={styles.pillFlag}>{item.flag}</Text>
                  <Text style={styles.pillText}>{item.name}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {step === 2 && (
          <View style={styles.phoneMockup}>
            <View style={styles.mockupStatusBar}>
              <Text style={styles.mockupTime}>9:41</Text>
              <View style={styles.mockupIcons}>
                <Ionicons name="cellular" size={12} color={Colors.gray500} />
                <Ionicons name="wifi" size={12} color={Colors.gray500} />
                <Ionicons name="battery-full" size={14} color={Colors.gray500} />
              </View>
            </View>

            <Text style={styles.mockupSectionTitle}>Indonesian Food</Text>
            <View style={styles.mockupGrid}>
              <View style={styles.mockupCard} />
              <View style={styles.mockupCard} />
              <View style={styles.mockupCard} />
            </View>

            <Text style={[styles.mockupSectionTitle, { marginTop: 20 }]}>Easy Dietary Recipe</Text>
            <View style={styles.mockupGrid}>
              <View style={styles.mockupCard} />
              <View style={styles.mockupCard} />
              <View style={styles.mockupCard} />
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={styles.phoneMockup}>
            <View style={styles.mockupStatusBar}>
              <Text style={styles.mockupTime}>9:41</Text>
              <View style={styles.mockupIcons}>
                <Ionicons name="cellular" size={12} color={Colors.gray500} />
                <Ionicons name="wifi" size={12} color={Colors.gray500} />
                <Ionicons name="battery-full" size={14} color={Colors.gray500} />
              </View>
            </View>

            <View style={styles.recipeImagePlaceholder}>
              <Ionicons name="restaurant-outline" size={48} color={Colors.gray400} />
              <View style={styles.bookmarkBadge}>
                <Ionicons name="bookmark" size={20} color={Colors.gray500} />
              </View>
            </View>

            <Text style={styles.mockupRecipeTitle}>Pad Thai</Text>
            <Text style={styles.mockupRecipeDesc} numberOfLines={3}>
              Pad Thai is a popular stir-fried noodle dish from Thailand. It typically consists of
              rice noodles stir-fried with ingredients such as tofu, shrimp, chic...
            </Text>
          </View>
        )}

        {step === 4 && (
          <View style={styles.socialContainer}>
            <View style={[styles.socialRow, { justifyContent: 'flex-start', paddingLeft: 20 }]}>
              <View style={styles.socialOuterCircle}>
                <View style={[styles.socialInnerCircle, { backgroundColor: '#E1306C' }]}>
                  <FontAwesome5 name="instagram" size={32} color={Colors.white} />
                </View>
              </View>
            </View>

            <View style={[styles.socialRow, { justifyContent: 'flex-end', paddingRight: 20 }]}>
              <View style={styles.socialOuterCircle}>
                <View style={[styles.socialInnerCircle, { backgroundColor: '#1877F2' }]}>
                  <FontAwesome5 name="facebook-f" size={30} color={Colors.white} />
                </View>
              </View>
            </View>

            <View style={[styles.socialRow, { justifyContent: 'flex-start', paddingLeft: 20 }]}>
              <View style={styles.socialOuterCircle}>
                <View style={[styles.socialInnerCircle, { backgroundColor: '#BD081C' }]}>
                  <FontAwesome5 name="pinterest-p" size={30} color={Colors.white} />
                </View>
              </View>
            </View>

            <View style={[styles.socialRow, { justifyContent: 'flex-end', paddingRight: 20 }]}>
              <View style={styles.socialOuterCircle}>
                <View style={[styles.socialInnerCircle, { backgroundColor: Colors.black }]}>
                  <Text style={styles.xLogo}>𝕏</Text>
                </View>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {[0, 1, 2, 3].map((idx) => (
            <View
              key={idx}
              style={[styles.dot, idx === featureIndex ? styles.dotActive : styles.dotInactive]}
            />
          ))}
        </View>

        {isLastStep ? (
          <AppButton title="Continue" onPress={() => completeOnboarding('/(tabs)')} />
        ) : (
          <View style={styles.buttonGroup}>
            <AppButton title="Next" onPress={() => setStep((prev) => prev + 1)} />
            <Pressable
              onPress={() => completeOnboarding('/(tabs)')}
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
  welcomeContainer: {
    flex: 1,
    backgroundColor: '#3A3530',
    justifyContent: 'flex-end',
  },
  welcomeHero: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  welcomeTitle: {
    color: Colors.white,
    fontFamily: 'Montserrat-Bold',
    fontSize: 48,
    lineHeight: 56,
  },
  welcomeSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 36,
    gap: 18,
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
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginPrompt: {
    color: Colors.black,
    fontFamily: 'Montserrat-Medium',
    fontSize: 14,
  },
  loginLink: {
    color: Colors.primary,
    fontFamily: 'Montserrat-Bold',
    fontSize: 14,
  },
  skipLink: {
    textAlign: 'center',
    color: Colors.gray500,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 13,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  headerTitle: {
    color: Colors.black,
    fontFamily: 'Montserrat-Bold',
    fontSize: 24,
  },
  headerDivider: {
    height: 1,
    backgroundColor: Colors.gray200,
    marginTop: 14,
    marginBottom: 16,
  },
  subtitle: {
    color: Colors.primary,
    fontFamily: 'Montserrat-Bold',
    fontSize: 15,
  },
  contentContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
    justifyContent: 'center',
  },
  pillsContainer: {
    gap: 14,
    paddingHorizontal: 12,
  },
  pillRow: {
    flexDirection: 'row',
  },
  recipePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: Colors.black,
    backgroundColor: Colors.white,
  },
  pillFlag: {
    fontSize: 16,
  },
  pillText: {
    color: Colors.black,
    fontFamily: 'Montserrat-Bold',
    fontSize: 14,
  },
  phoneMockup: {
    borderWidth: 2,
    borderColor: Colors.gray200,
    borderRadius: 28,
    padding: 18,
    backgroundColor: Colors.white,
  },
  mockupStatusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  mockupTime: {
    color: Colors.gray500,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
  },
  mockupIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mockupSectionTitle: {
    color: Colors.gray500,
    fontFamily: 'Montserrat-Bold',
    fontSize: 16,
    marginBottom: 10,
  },
  mockupGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  mockupCard: {
    flex: 1,
    height: 82,
    borderRadius: 6,
    backgroundColor: Colors.gray200,
  },
  recipeImagePlaceholder: {
    height: 170,
    borderRadius: 12,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    position: 'relative',
  },
  bookmarkBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  mockupRecipeTitle: {
    color: Colors.gray500,
    fontFamily: 'Montserrat-Bold',
    fontSize: 18,
    marginBottom: 6,
  },
  mockupRecipeDesc: {
    color: Colors.gray400,
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    lineHeight: 18,
  },
  socialContainer: {
    gap: 8,
  },
  socialRow: {
    flexDirection: 'row',
  },
  socialOuterCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFE5B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialInnerCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  xLogo: {
    color: Colors.white,
    fontSize: 28,
    fontWeight: '700',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotActive: {
    backgroundColor: Colors.primary,
  },
  dotInactive: {
    backgroundColor: Colors.gray200,
  },
  buttonGroup: {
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
