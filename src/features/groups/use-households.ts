import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useSession } from '@/features/auth/session';
import { loadHouseholds, type Household } from './service';

type Result = {
  scope: string;
  households?: Household[];
  error?: string;
};

export function useHouseholds(id?: string) {
  const userId = useSession()?.user.id;
  const [result, setResult] = useState<Result>();
  const [version, setVersion] = useState(0);
  const scope = userId + '/' + (id ?? '') + '/' + version;

  useFocusEffect(useCallback(() => {
    if (!userId) return;
    let active = true;
    setResult({ scope });
    loadHouseholds(id).then(households => {
      if (active) setResult({ scope, households });
    }).catch(error => {
      if (active) setResult({ scope, error: error.message || 'Couldn’t load households.' });
    });
    return () => { active = false; };
  }, [id, scope, userId]));

  const current = result?.scope === scope ? result : undefined;
  return {
    households: current?.households,
    error: current?.error,
    retry: () => setVersion(value => value + 1),
  };
}
