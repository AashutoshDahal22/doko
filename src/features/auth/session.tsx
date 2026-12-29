import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { Brand, Button, Notice, Screen } from '@/components/ui/controls';
import { supabase } from '@/lib/supabase';

const SessionContext = createContext<Session | null | undefined>(undefined);
export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    const { auth } = supabase;
    let restoring = true;
    const timeout = setTimeout(() => setFailed(true), 15000);

    function finish(next: Session | null) {
      restoring = false;
      clearTimeout(timeout);
      setSession(next);
      setFailed(false);
    }

    // getSession reports refresh errors which INITIAL_SESSION can present as null.
    const { data } = auth.onAuthStateChange((event, next) => {
      if (event !== 'INITIAL_SESSION') finish(next);
    });
    auth.getSession().then(({ data, error }) => {
      if (!restoring) return;
      if (error) setFailed(true);
      else finish(data.session);
    }).catch(() => {
      if (restoring) setFailed(true);
    });

    const subscription = Platform.OS === 'web' ? undefined :
      AppState.addEventListener('change', (state) => {
        if (state === 'active') void auth.startAutoRefresh();
        else void auth.stopAutoRefresh();
      });

    return () => {
      restoring = false;
      clearTimeout(timeout);
      data.subscription.unsubscribe();
      subscription?.remove();
    };
  }, [attempt]);

  if (failed) {
    return (
      <Screen center>
        <Brand />
        <Notice text="Couldn’t restore your session. Check your connection and try again." />
        <Button label="Retry" onPress={() => {
          setFailed(false);
          setAttempt(value => value + 1);
        }} />
      </Screen>
    );
  }

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
