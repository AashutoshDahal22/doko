import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Brand, Button, Field, Notice, Screen } from '@/components/ui/controls';
import { authenticate } from '@/features/auth/service';
import { validateCredentials } from '@/features/auth/validate';
import { useAction } from '@/hooks/use-action';

export default function Login() {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const { run, pending, error, setError } = useAction();

  function submit() {
    setMessage('');
    const issue = validateCredentials(email, password, signup);
    if (issue) return setError(issue);
    void run(async () => {
      if (await authenticate(email, password, signup)) {
        setPassword('');
        setSignup(false);
        setMessage('Check your email to confirm your account, then log in.');
      }
    }, 'Could not connect. Please try again.');
  }

  return (
    <Screen center>
      <Brand />
      <ThemedText type="subtitle">{signup ? 'Create your account' : 'Welcome back'}</ThemedText>
      <ThemedText themeColor="textSecondary">Keep your household shopping in one place.</ThemedText>
      <Field label="Email" keyboardType="email-address" autoComplete="email"
        placeholder="you@example.com" editable={!pending} value={email} onChangeText={setEmail} />
      <Field label="Password" secureTextEntry autoComplete={signup ? 'new-password' : 'current-password'}
        placeholder={signup ? 'At least 6 characters' : 'Enter your password'} editable={!pending}
        value={password} onChangeText={setPassword} returnKeyType="done" onSubmitEditing={submit} />
      <Notice text={error} />
      <Notice text={message} success />
      <Button label={signup ? 'Sign up' : 'Log in'} pending={pending} onPress={submit} />
      <Button label={signup ? 'Back to login' : 'Create an account'} secondary disabled={pending}
        onPress={() => {
          setSignup(!signup);
          setPassword('');
          setError('');
          setMessage('');
        }} />
    </Screen>
  );
}
