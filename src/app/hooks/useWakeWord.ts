import { useEffect } from 'react';
import {
  useWakeWordStore,
  startWakeWordService,
  stopWakeWordService,
} from '@features/voice-wakeword';
import { useRegisterStore } from '@features/register-transaction';

// Keeps the always-on voice service in sync with the user's opt-in setting.
// The service deliberately keeps running while the app is backgrounded (that's
// the whole point), so we only start/stop it when the setting flips — not on
// app focus changes. `ready` gates it until the session is hydrated + onboarded.
//
// The in-app voice modal (register step 'voice') uses the Google recognizer,
// which needs exclusive use of the microphone. Vosk holds the mic via its
// foreground service, so the in-app mic would silently fail while "Escuchar"
// is on. We pause Vosk for as long as that modal is open and resume it on close.
export function useWakeWord(ready: boolean): void {
  const enabled = useWakeWordStore((s) => s.enabled);
  const voiceModalOpen = useRegisterStore((s) => s.step === 'voice');

  useEffect(() => {
    if (!ready) return;
    if (enabled && !voiceModalOpen) {
      void startWakeWordService();
    } else {
      void stopWakeWordService();
    }
  }, [ready, enabled, voiceModalOpen]);
}
