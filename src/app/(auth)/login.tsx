import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { Colors } from '@/constants/colors';
import { getSupabase } from '@/lib/supabase';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  async function signIn() {
    if (!email.trim() || !password) {
      Alert.alert('Required', 'Enter email and password.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await getSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) Alert.alert('Sign in failed', error.message);
    } catch (error) {
      Alert.alert('Sign in failed', error instanceof Error ? error.message : 'Unknown error.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Welcome Back!</Text>

        <View style={styles.card}>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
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

          <Pressable
            onPress={() => setRememberMe((prev) => !prev)}
            style={styles.rememberRow}>
            <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
              {rememberMe && <Ionicons name="checkmark" size={14} color={Colors.white} />}
            </View>
            <Text style={styles.rememberText}>Remember me</Text>
          </Pressable>

          <Pressable
            onPress={() =>
              Alert.alert('Forgot Password', 'Password reset instructions will be sent to your email.')
            }>
            <Text style={styles.forgot}>Forgot your password?</Text>
          </Pressable>
        </View>
      </ScrollView>

      <View style={styles.bottomSheet}>
        <AppButton title="Login" onPress={signIn} loading={loading} />

        <View style={styles.orRow}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>Or</Text>
          <View style={styles.orLine} />
        </View>

        <Text style={styles.registerText}>
          Don’t have an account?{' '}
          <Link href="/(auth)/signup" style={styles.registerLink}>
            Register
          </Link>
        </Text>

        <Pressable onPress={() => router.replace('/(tabs)')} hitSlop={8}>
          <Text style={styles.guestLink}>Continue as guest</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#43413E',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 24,
  },
  title: {
    color: Colors.white,
    fontFamily: 'Montserrat-Bold',
    fontSize: 26,
    textAlign: 'center',
    marginBottom: 24,
  },
  card: {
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
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  rememberText: {
    color: Colors.black,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 13,
  },
  forgot: {
    textAlign: 'center',
    color: Colors.black,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 13,
    marginTop: 4,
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
  registerText: {
    textAlign: 'center',
    color: Colors.black,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 14,
  },
  registerLink: {
    color: Colors.primary,
    fontFamily: 'Montserrat-Bold',
  },
  guestLink: {
    textAlign: 'center',
    color: Colors.gray500,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 13,
  },
});
