import { useSyncExternalStore } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

const subscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

export function useColorScheme() {
  const hydrated = useSyncExternalStore(subscribe, onClient, onServer);
  const scheme = useRNColorScheme();
  return hydrated ? scheme : 'light';
}
