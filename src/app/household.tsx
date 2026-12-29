import { router, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, Field, Notice, Screen } from '@/components/ui/controls';
import { saveHousehold } from '@/features/groups/service';
import { validateHousehold } from '@/features/groups/validation';
import { useAction } from '@/hooks/use-action';

export default function HouseholdForm() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const joining = mode === 'join';
  const [input, setInput] = useState('');
  const { run, pending, error, setError } = useAction();
  const navigation = useNavigation();
  const [saved, setSaved] = useState(false);
  const allowExit = usePreventRemove(pending && !saved);
  const busy = pending || saved;

  function submit() {
    if (busy || !navigation.isFocused()) return;
    const issue = validateHousehold(input, joining);
    if (issue) return setError(issue);
    void run(async () => {
      const id = await saveHousehold(input, joining);
      if (!navigation.isFocused()) return;
      setSaved(true);
      allowExit();
      router.replace({ pathname: '/groups/[id]', params: { id } });
    }, 'Couldn’t save your household. Please try again.');
  }

  return (
    <Screen>
      <ThemedText type="subtitle">{joining ? 'Join a household' : 'Create a household'}</ThemedText>
      <ThemedText themeColor="textSecondary">
        {joining ? 'Ask a member for the code shown on their household page.'
          : 'Choose a name everyone will recognize. You’ll get a code to invite others.'}
      </ThemedText>
      <Field label={joining ? 'Invite code' : 'Household name'} value={input}
        onChangeText={text => {
          setInput(text);
          setError('');
        }}
        autoCapitalize={joining ? 'characters' : 'words'} placeholder={joining ? 'XXXX-XXXX-XXXX-XXXX' : 'Our home'}
        editable={!busy} returnKeyType="done" onSubmitEditing={submit} />
      <Notice text={error} />
      <Button label={joining ? 'Join household' : 'Create household'} pending={busy} onPress={submit} />
      <Button secondary label="Cancel" disabled={busy} onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}
