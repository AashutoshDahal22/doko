import type { ConfigContext, ExpoConfig } from 'expo/config';

export default function configure({ config }: ConfigContext): ExpoConfig {
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (key && !key.startsWith('sb_publishable_')) {
    throw new Error('Doko requires a Supabase publishable key (sb_publishable_…). Never use a secret key.');
  }
  return { ...config, name: 'Doko', slug: 'doko' };
}
