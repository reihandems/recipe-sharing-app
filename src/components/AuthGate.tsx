import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { Colors } from '@/constants/colors';

type Props = {
  title: string;
  message: string;
  icon?: keyof typeof Ionicons.glyphMap;
};

export function AuthGate({ title, message, icon = 'lock-closed-outline' }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <Ionicons name={icon} size={34} color={Colors.primary} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>

        <View style={styles.actions}>
          <AppButton title="Log In" onPress={() => router.push('/(auth)/login')} />
          <AppButton
            title="Create Account"
            variant="outline"
            onPress={() => router.push('/(auth)/signup')}
          />
        </View>

        <Pressable onPress={() => router.replace('/(tabs)')} hitSlop={8}>
          <Text style={styles.guestLink}>Continue browsing as guest</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 14,
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: 6,
    fontFamily: 'Montserrat-Bold',
    fontSize: 20,
    color: Colors.black,
    textAlign: 'center',
  },
  message: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 13,
    lineHeight: 20,
    color: Colors.gray700,
    textAlign: 'center',
    marginBottom: 10,
  },
  actions: { width: '100%', gap: 10 },
  guestLink: {
    marginTop: 4,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 13,
    color: Colors.gray500,
  },
});
