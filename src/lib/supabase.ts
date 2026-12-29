import { createClient } from '@supabase/supabase-js';

import type { Database } from './database.types';
import { storage } from './storage';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

function configure() {
  if (!url || !key?.startsWith('sb_publishable_')) return null;
  try {
    return createClient<Database>(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storage,
      },
    });
  } catch {
    return null;
  }
}

export const supabase = configure();

export function client() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}
