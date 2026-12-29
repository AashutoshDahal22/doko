import { client } from '@/lib/supabase';

export async function authenticate(email: string, password: string, signup: boolean) {
  const credentials = { email: email.trim(), password };
  const auth = client().auth;
  const { data, error } = signup
    ? await auth.signUp(credentials)
    : await auth.signInWithPassword(credentials);
  if (error) throw error;
  return signup && !data.session;
}

export async function logout() {
  const { error } = await client().auth.signOut({ scope: 'local' });
  if (error) throw error;
}
