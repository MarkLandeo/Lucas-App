// One-shot command capture with the ONLINE/Google recognizer
// (expo-speech-recognition), used by the wake-word service AFTER Vosk has
// detected "FinCoach". Google transcribes the spoken command far more accurately
// than the small offline Vosk model — crucially it can spell brand-NEW customer
// names. The `contextualStrings` option biases it toward the words we expect
// (the saved customer names + command verbs) WITHOUT restricting it, so new
// names still come through.
//
// Resolves with the recognized phrase, or null when nothing usable was captured
// (no speech, no network for the online recognizer, permission/handoff failure)
// so the caller can fall back to the offline Vosk transcription. The module is
// required lazily so importing the service never crashes where the native side
// is absent (web/tests).

type SpeechApi = typeof import('expo-speech-recognition');

let speechApi: SpeechApi | null = null;
function speech(): SpeechApi {
  speechApi = speechApi ?? (require('expo-speech-recognition') as SpeechApi);
  return speechApi;
}

type Sub = { remove: () => void };

export function captureWithGoogle(
  contextualStrings: string[] = [],
  timeoutMs = 8000,
): Promise<string | null> {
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

    try {
      subs.push(
        mod.addListener('result', (e) => {
          // Only act on the final transcript; interims are disabled below anyway.
          if (e.isFinal) finish((e.results?.[0]?.transcript ?? '').trim() || null);
        }),
      );
      subs.push(mod.addListener('error', () => finish(null)));
      // `end` without a prior final result means nothing was understood.
      subs.push(mod.addListener('end', () => finish(null)));
      mod.start({
        lang: 'es-PE',
        interimResults: false,
        continuous: false,
        contextualStrings: contextualStrings.slice(0, 100),
      });
      // Safety net: never hang the foreground service if no event ever fires.
      timer = setTimeout(() => finish(null), timeoutMs);
    } catch {
      finish(null);
    }
  });
}
