import { useEffect } from 'react';
import {
  useWakeWordStore,
  startWakeWordService,
  stopWakeWordService,
} from '@features/voice-wakeword';

// Keeps the always-on voice service in sync with the user's opt-in setting.
// The service deliberately keeps running while the app is backgrounded (that's
// the whole point), so we only start/stop it when the setting flips — not on
// app focus changes. `ready` gates it until the session is hydrated + onboarded.
export function useWakeWord(ready: boolean): void {
  const enabled = useWakeWordStore((s) => s.enabled);

  useEffect(() => {
    if (!ready) return;
    if (enabled) {
      void startWakeWordService();
    } else {
      void stopWakeWordService();
    }
  }, [ready, enabled]);
}
