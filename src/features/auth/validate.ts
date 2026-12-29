export function validateCredentials(email: string, password: string, signup: boolean) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address.';
  if (!password) return 'Enter your password.';
  if (signup && password.length < 6) return 'Use at least 6 characters for your password.';
  return '';
}
