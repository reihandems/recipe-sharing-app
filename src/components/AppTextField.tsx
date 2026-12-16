import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

import { Colors } from '@/constants/colors';

type Props = TextInputProps & {
  label: string;
};

export function AppTextField({ label, style, ...props }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor={Colors.gray500}
        style={[styles.input, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, width: '100%' },
  label: {
    color: Colors.black,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.white,
    paddingHorizontal: 12,
    color: Colors.black,
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 12,
  },
});
