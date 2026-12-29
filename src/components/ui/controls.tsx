import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet,
  TextInput, View, type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

export function Screen({ children, center = false }: { children: ReactNode; center?: boolean }) {
  const theme = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[
          styles.screen, center && { justifyContent: 'center' },
        ]}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Brand() {
  return (
    <View style={styles.brand}>
      <Image source={require('@/assets/images/doko.png')} style={styles.mark} />
      <ThemedText style={styles.wordmark}>Doko</ThemedText>
    </View>
  );
}

export function Loading() {
  return (
    <Screen center>
      <View style={styles.loading}>
        <Brand />
        <ActivityIndicator size="large" color="#27916D" accessibilityLabel="Loading Doko" />
      </View>
    </Screen>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
      {children}
    </View>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const theme = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <TextInput
        accessibilityLabel={label}
        autoCorrect={false}
        autoCapitalize="none"
        placeholderTextColor={theme.textSecondary}
        selectionColor={theme.accent}
        style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.backgroundElement }]}
        {...props}
      />
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  pending?: boolean;
  disabled?: boolean;
};

export function Button({ label, onPress, secondary, pending, disabled }: ButtonProps) {
  const theme = useTheme();
  const color = secondary ? theme.accent : theme.background;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: pending, disabled: disabled || pending }}
      disabled={disabled || pending}
      style={({ pressed }) => [styles.button, {
        backgroundColor: secondary ? theme.backgroundSelected : theme.accent,
        opacity: disabled || pressed ? 0.65 : 1,
      }]}
      onPress={onPress}>
      {pending ? <ActivityIndicator color={color} /> :
        <ThemedText style={{ color, fontWeight: '700' }}>{label}</ThemedText>}
    </Pressable>
  );
}

export function Notice({ text, success }: { text: string; success?: boolean }) {
  const theme = useTheme();
  if (!text) return null;
  return (
    <ThemedText accessibilityRole="alert" type="small" style={{ color: success ? theme.accent : theme.danger }}>
      {text}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  screen: {
    width: '100%', maxWidth: 520, alignSelf: 'center', padding: 24, paddingVertical: 32,
    gap: 18, flexGrow: 1,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  mark: { width: 52, height: 52, borderRadius: 16 },
  wordmark: { fontSize: 34, lineHeight: 42, fontWeight: '800', letterSpacing: -1.2 },
  loading: { gap: 16, alignItems: 'center' },
  card: { gap: 14, padding: 20, borderRadius: 22, borderWidth: 1 },
  input: { minHeight: 54, borderWidth: 1, borderRadius: 14, fontSize: 16, paddingHorizontal: 16 },
  button: { minHeight: 52, padding: 12, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
