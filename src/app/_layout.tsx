import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand, Loading, Screen } from '@/components/ui/controls';
import { SessionProvider, useSession } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';

void SplashScreen.preventAutoHideAsync();

function Routes() {
  const session = useSession();

  useEffect(() => {
    // The branded loading screen can now take over during session restoration.
    void SplashScreen.hideAsync();
  }, []);

  if (!supabase) {
    return (
      <Screen center>
        <Brand />
        <ThemedText type="subtitle">Setup needed</ThemedText>
        <ThemedText>Set the Supabase URL and publishable key in .env.local using .env.example, then restart Expo.</ThemedText>
      </Screen>
    );
  }
  if (session === undefined) return <Loading />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="household" />
        <Stack.Screen name="groups/[id]" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SessionProvider>
        <Routes />
      </SessionProvider>
    </ThemeProvider>
  );
}
