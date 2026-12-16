import 'react-native-url-polyfill/auto';

import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  useFonts,
} from '@expo-google-fonts/montserrat';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StyleSheet, Text, View } from 'react-native';

import { SplashScreenView } from '@/components/SplashScreenView';
import { Colors } from '@/constants/colors';
import { AuthProvider } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    'Montserrat-Regular': Montserrat_400Regular,
    'Montserrat-Medium': Montserrat_500Medium,
    'Montserrat-SemiBold': Montserrat_600SemiBold,
    'Montserrat-Bold': Montserrat_700Bold,
  });
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    if (!fontsLoaded) return;
    SplashScreen.hideAsync().catch(() => {});
    const timer = setTimeout(() => setShowSplash(false), 1200);
    return () => clearTimeout(timer);
  }, [fontsLoaded]);

  if (!fontsLoaded || showSplash) return <SplashScreenView />;

  if (!isSupabaseConfigured) {
    return (
      <SafeAreaProvider>
        <View style={styles.setupPage}>
          <Text style={styles.setupTitle}>Hubungkan Supabase</Text>
          <Text style={styles.setupText}>
            File konfigurasi Supabase belum tersedia. Salin .env.example menjadi .env, lalu isi
            EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY dari Project Settings →
            API di dashboard Supabase.
          </Text>
          <Text style={styles.setupHint}>Setelah itu, mulai ulang Expo dengan: npx expo start -c</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Slot />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  setupPage: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: Colors.white,
    gap: 12,
  },
  setupTitle: {
    color: Colors.black,
    fontFamily: 'Montserrat-Bold',
    fontSize: 24,
  },
  setupText: {
    color: Colors.gray700,
    fontFamily: 'Montserrat-Regular',
    fontSize: 14,
    lineHeight: 22,
  },
  setupHint: {
    color: Colors.primary,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
    marginTop: 8,
  },
});
