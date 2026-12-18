import { router } from 'expo-router';
import { Alert } from 'react-native';

export function promptLogin(title: string, message: string) {
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Log In', onPress: () => router.push('/(auth)/login') },
    { text: 'Sign Up', onPress: () => router.push('/(auth)/signup') },
  ]);
}
