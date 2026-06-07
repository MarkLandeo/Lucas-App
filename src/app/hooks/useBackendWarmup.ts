import { useEffect } from 'react';
import { AppState } from 'react-native';
import { wakeBackend } from '@shared/api';

// Render's free tier spins the backend down after ~15 min idle, and a cold start
// takes ~30s — long enough to break a voice command if the server was asleep when
// the user acted. To avoid that, we keep it warm PROACTIVELY: ping a bit more
// often than the idle timeout, but ONLY while the app is in the foreground.
//
// This is deliberately gentle (not a DoS): wakeBackend() itself throttles to one
// ping/min max with a single request in flight, the interval is well under the
// idle window, and we stop entirely when the app is backgrounded (no point
// warming a server the user isn't about to use, and it saves battery + traffic).
const KEEP_WARM_MS = 10 * 60 * 1000; // 10 min — comfortably under the ~15 min idle limit

export function useBackendWarmup(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setInterval> | null = null;
    const startLoop = () => {
      if (!timer) timer = setInterval(wakeBackend, KEEP_WARM_MS);
    };
    const stopLoop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    // Warm right away, then keep it warm on a gentle cadence.
    wakeBackend();
    startLoop();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        // Back in the app: warm immediately so the next action won't wait on a
        // cold start, and resume the cadence.
        wakeBackend();
        startLoop();
      } else {
        stopLoop();
      }
    });

    return () => {
      stopLoop();
      sub.remove();
    };
  }, [enabled]);
}
