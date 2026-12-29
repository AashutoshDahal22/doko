import { useRef, useState } from 'react';

export function useAction() {
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>, fallback: string) {
    if (running.current) return;
    running.current = true;
    setPending(true);
    setError('');
    try {
      await action();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '';
      setError(/network|fetch|timeout|offline/i.test(message)
        ? 'Check your connection and try again.'
        : message || fallback);
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return { run, pending, error, setError };
}
