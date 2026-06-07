import { API_URL, SYNC_ENABLED, SYNC_DEBUG } from '@shared/config';
import { ensureSession } from './session';

// Whisper FALLBACK. On-device recognition (Vosk/Google) runs first and works
// offline; only when it fails AND there's connectivity do we upload the recorded
// audio to the backend (Groq/Whisper via POST /voice/transcribe) for a better
// transcription. The backend returns ONLY the text — parsing and saving stay
// local, so the offline-first model is untouched.
//
// Resolves with the transcript, or null when the fallback isn't usable (sync
// disabled, no session, offline, cold-start timeout, or Whisper failure) so the
// caller falls back to the normal "no te entendí" message.

// Whisper + a possible Render cold start can take a while; give it room but not
// forever, so an offline device doesn't spin indefinitely before giving up.
const TRANSCRIBE_TIMEOUT_MS = 30000;

function log(...args: unknown[]): void {
  if (SYNC_DEBUG) console.log('[Lucas][whisper]', ...args);
}

export async function transcribeAudio(uri: string | null): Promise<string | null> {
  if (!SYNC_ENABLED || !uri) return null;

  const token = await ensureSession();
  if (!token) return null; // no device session yet (offline / first run)

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TRANSCRIBE_TIMEOUT_MS);
  try {
    const form = new FormData();
    // React Native's fetch accepts a { uri, name, type } file object in FormData.
    form.append('audio', { uri, name: 'audio.wav', type: 'audio/wav' } as unknown as Blob);

    // NOTE: do NOT set Content-Type — RN sets the multipart boundary itself.
    const res = await fetch(`${API_URL}/voice/transcribe`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
      signal: controller.signal,
    });

    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      log('failed', res.status, json?.error);
      return null;
    }
    const transcription = (json?.text ?? '').trim();
    log('ok', transcription);
    return transcription || null;
  } catch (e) {
    log('network error', (e as Error)?.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
