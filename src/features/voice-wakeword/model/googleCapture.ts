// One-shot command capture with the ONLINE/Google recognizer
// (expo-speech-recognition), used by the wake-word service AFTER Vosk has
// detected "FinCoach". This uses the EXACT same engine and config as the in-app
// mic (`VoiceModal.startListening`) — `{ lang: 'es-PE', interimResults: true,
// continuous: false }`, no biasing — so background precision matches the in-app
// mic the user already trusts. Google transcribes brand-new customer names on
// its own; the earlier `contextualStrings` bias was dropped because the in-app
// mic doesn't use it and the bias could push the result toward wrong words.
//
// Resolves with the recognized phrase, or null when nothing usable was captured
// (no speech, no network, permission/handoff failure) so the caller can fall
// back to the offline Vosk transcription. Lazily required so importing the
// service never crashes where the native side is absent (web/tests).

type SpeechApi = typeof import('expo-speech-recognition');

let speechApi: SpeechApi | null = null;
function speech(): SpeechApi {
  speechApi = speechApi ?? (require('expo-speech-recognition') as SpeechApi);
  return speechApi;
}

type Sub = { remove: () => void };

// Lets an in-flight background capture be force-stopped — critical so opening the
// in-app mic can release Google's microphone before it starts its own session
// (otherwise the two Google sessions would collide, the bug seen before).
let cancelActive: (() => void) | null = null;

/** Aborts a background Google capture if one is running. No-op otherwise. */
export function cancelGoogleCapture(): void {
  cancelActive?.();
}

export function captureWithGoogle(timeoutMs = 10000): Promise<string | null> {
  let mod: SpeechApi['ExpoSpeechRecognitionModule'];
  try {
    mod = speech().ExpoSpeechRecognitionModule;
  } catch {
    return Promise.resolve(null);
  }

  return new Promise<string | null>((resolve) => {
    let settled = false;
    const subs: Sub[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;

    function finish(result: string | null) {
      if (settled) return;
      settled = true;
      cancelActive = null;
      if (timer) clearTimeout(timer);
      subs.forEach((s) => {
        try {
          s.remove();
        } catch {
          /* ignore */
        }
      });
      try {
        mod.abort();
      } catch {
        /* already stopped */
      }
      resolve(result);
    }

    // Expose this session's abort so the service can release the mic on demand.
    cancelActive = () => finish(null);

    try {
      subs.push(
        mod.addListener('result', (e) => {
          // Act only on the final transcript; interims (like the in-app mic) just
          // stream partial text we don't need here.
          if (e.isFinal) finish((e.results?.[0]?.transcript ?? '').trim() || null);
        }),
      );
      subs.push(mod.addListener('error', () => finish(null)));
      // `end` without a prior final result means nothing was understood.
      subs.push(mod.addListener('end', () => finish(null)));
      // Identical config to the in-app mic (VoiceModal.startListening).
      mod.start({ lang: 'es-PE', interimResults: true, continuous: false });
      // Safety net: never hang the foreground service if no event ever fires.
      timer = setTimeout(() => finish(null), timeoutMs);
    } catch {
      finish(null);
    }
  });
}
