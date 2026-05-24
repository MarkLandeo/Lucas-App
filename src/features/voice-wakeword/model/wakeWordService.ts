import { PermissionsAndroid, Platform } from 'react-native';
import { ENTRY_TYPES } from '@entities/transaction';
import { FC } from '@shared/config';
import { VOSK_GRAMMAR } from './voskGrammar';
import { parseWakeCommand, hasWakeWord, type WakeCommand } from './parseWakeCommand';
import { recordEntry } from './recordEntry';

// Native modules are required lazily so importing this file never crashes on web
// or in environments where the native side is absent. Everything below only runs
// on Android, behind a Platform guard.
type VoskApi = typeof import('react-native-vosk');
type NotifeeApi = typeof import('@notifee/react-native');

let voskApi: VoskApi | null = null;
let notifeeMod: NotifeeApi | null = null;
function vosk(): VoskApi {
  voskApi = voskApi ?? (require('react-native-vosk') as VoskApi);
  return voskApi;
}
function notifeeApi(): NotifeeApi {
  notifeeMod = notifeeMod ?? (require('@notifee/react-native') as NotifeeApi);
  return notifeeMod;
}

const FG_NOTIF_ID = 'fincoach-listening';
const FG_CHANNEL_ID = 'fincoach-listening';
const TOAST_CHANNEL_ID = 'fincoach-events';
const MODEL_NAME = 'model-es';

type Sub = { remove: () => void };

let runnerRegistered = false;
let listeners: Sub[] = [];
let modelLoaded = false;
let running = false;
// Whether the active recognizer uses the constrained grammar. Flipped to false
// when grammar start fails and we fall back to open recognition, so restarts
// keep using the mode that actually worked.
let useGrammar = true;
let stopForegroundTask: (() => void) | null = null;

function errText(err: unknown): string {
  const m = err instanceof Error ? err.message : String(err);
  return m ? m.slice(0, 140) : 'Error desconocido.';
}

function isSupported(): boolean {
  return Platform.OS === 'android';
}

// RECORD_AUDIO is a "dangerous" permission: declaring it in the manifest is not
// enough, it must be granted at runtime. Without this the foreground service
// starts but Vosk can never capture audio (the recognizer fails silently), which
// is why the notification showed yet nothing was ever registered. We request it
// up-front so the OS prompt appears the moment listening is enabled.
export async function ensureMicPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const already = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    );
    if (already) return true;
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: 'Permitir micrófono',
        message:
          'FinCoach necesita el micrófono para escucharte y registrar tus ventas y gastos por voz.',
        buttonPositive: 'Permitir',
        buttonNegative: 'Ahora no',
      },
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

// Notifee keeps the OS from killing our process while this promise stays pending.
// We start the recognizer here and only resolve when the service is stopped.
function registerRunnerOnce(): void {
  if (runnerRegistered) return;
  runnerRegistered = true;
  const notifee = notifeeApi().default;
  notifee.registerForegroundService(
    () =>
      new Promise((resolve) => {
        stopForegroundTask = resolve;
        void startRecognizer();
      }),
  );
}

/**
 * Registers the foreground-service runner. Notifee requires this to happen as
 * early as possible (app entry point) so Android can re-attach the task when it
 * restarts the service after the app was backgrounded. Safe to call on every
 * launch — it's idempotent and a no-op off Android.
 */
export function registerWakeWordRunner(): void {
  if (!isSupported()) return;
  registerRunnerOnce();
}

async function startRecognizer(): Promise<void> {
  const V = vosk();

  // 1) Load the model. This is the step most likely to fail: the ~40MB model
  // must have been bundled into the APK assets by the react-native-vosk plugin.
  // Report the real error so an on-device test tells us exactly what's wrong.
  try {
    if (!modelLoaded) {
      await V.loadModel(MODEL_NAME);
      modelLoaded = true;
    }
  } catch (err) {
    running = false;
    // eslint-disable-next-line no-console
    console.warn('[wakeword] loadModel failed:', err);
    await notifyError(`No encontré el modelo de voz. (${errText(err)})`);
    return;
  }

  attachListeners();

  // 2) Start recognizing. Prefer the constrained grammar (lighter on battery),
  // but if the engine rejects it — e.g. a grammar word is outside the model's
  // vocabulary, which makes start() throw on some builds — fall back to open
  // recognition so the listener still works instead of failing outright.
  try {
    await V.start({ grammar: VOSK_GRAMMAR });
    useGrammar = true;
    running = true;
  } catch (errGrammar) {
    // eslint-disable-next-line no-console
    console.warn('[wakeword] grammar start failed, retrying open:', errGrammar);
    try {
      await V.start({});
      useGrammar = false;
      running = true;
    } catch (errOpen) {
      running = false;
      // eslint-disable-next-line no-console
      console.warn('[wakeword] start failed:', errOpen);
      await notifyError(`No pude iniciar el micrófono. (${errText(errOpen)})`);
    }
  }
}

function attachListeners(): void {
  if (listeners.length) return;
  const V = vosk();
  listeners.push(V.onResult((text) => void handleTranscript(text)));
  listeners.push(
    V.onError((e) => {
      // eslint-disable-next-line no-console
      console.warn('[wakeword] vosk error:', e);
      void restartSoon();
    }),
  );
  // If the engine stops on its own (timeout/stream end), bring it back so the
  // wake word stays live for the whole foreground-service session.
  listeners.push(V.onTimeout(() => void restartSoon()));
  // The final result text was previously discarded; on some devices the complete
  // phrase only arrives here. Parse it too (de-dup in handleTranscript guards
  // against double registration with onResult), then keep listening.
  listeners.push(
    V.onFinalResult((text) => {
      void handleTranscript(text);
      void restartSoon();
    }),
  );
}

function detachListeners(): void {
  listeners.forEach((s) => s.remove());
  listeners = [];
}

let restartTimer: ReturnType<typeof setTimeout> | null = null;
async function restartSoon(): Promise<void> {
  if (!running) return;
  if (restartTimer) return;
  restartTimer = setTimeout(async () => {
    restartTimer = null;
    if (!running) return;
    try {
      await vosk().start(useGrammar ? { grammar: VOSK_GRAMMAR } : {});
    } catch {
      /* will retry on next event */
    }
  }, 400);
}

// De-dup so onResult + onFinalResult (or a quick restart) can't register the
// same utterance twice.
let lastCmdKey = '';
let lastCmdAt = 0;
let lastHeardAt = 0;

async function handleTranscript(text: string): Promise<void> {
  const phrase = (text || '').trim();
  if (!phrase) return;

  const cmd = parseWakeCommand(phrase);
  if (!cmd) {
    // Heard the wake word but couldn't pull out a command — echo back what we
    // heard (throttled) so the user knows the mic works and can rephrase.
    if (hasWakeWord(phrase) && Date.now() - lastHeardAt > 5000) {
      lastHeardAt = Date.now();
      await notifyHeard(phrase);
    }
    return;
  }

  const key = `${cmd.typeId}:${cmd.amount}:${cmd.note ?? ''}`;
  const now = Date.now();
  if (key === lastCmdKey && now - lastCmdAt < 4000) return;
  lastCmdKey = key;
  lastCmdAt = now;

  await recordEntry(cmd.typeId, cmd.amount, cmd.note);
  await notifySuccess(cmd);
}

async function notifyHeard(phrase: string): Promise<void> {
  try {
    const { default: notifee, AndroidImportance } = notifeeApi();
    const channelId = await notifee.createChannel({
      id: TOAST_CHANNEL_ID,
      name: 'FinCoach registros',
      importance: AndroidImportance.HIGH,
    });
    await notifee.displayNotification({
      title: '🎙️ Te escuché, pero no entendí el monto',
      body: `"${phrase}" — di, por ejemplo, "FinCoach, vendí 20 soles".`,
      android: {
        channelId,
        smallIcon: 'ic_launcher',
        pressAction: { id: 'default' },
        timeoutAfter: 6000,
      },
    });
  } catch {
    /* notifications are best-effort */
  }
}

async function notifyError(detail?: string): Promise<void> {
  try {
    const { default: notifee, AndroidImportance } = notifeeApi();
    const channelId = await notifee.createChannel({
      id: TOAST_CHANNEL_ID,
      name: 'FinCoach registros',
      importance: AndroidImportance.HIGH,
    });
    await notifee.displayNotification({
      title: '⚠️ No pude activar la escucha por voz',
      body: detail ?? 'Apaga y vuelve a encender "Escuchar FinCoach" en Perfil.',
      android: {
        channelId,
        smallIcon: 'ic_launcher',
        pressAction: { id: 'default' },
      },
    });
  } catch {
    /* notifications are best-effort */
  }
}

async function notifySuccess(cmd: WakeCommand): Promise<void> {
  const { default: notifee, AndroidImportance } = notifeeApi();
  const type = ENTRY_TYPES.find((t) => t.id === cmd.typeId);
  const label = type?.label ?? 'Movimiento';
  const channelId = await notifee.createChannel({
    id: TOAST_CHANNEL_ID,
    name: 'FinCoach registros',
    importance: AndroidImportance.HIGH,
    vibration: true,
  });
  await notifee.displayNotification({
    title: `${type?.emoji ?? '✅'} ${label} registrada`,
    body: `S/${cmd.amount}${cmd.note ? ` · ${cmd.note}` : ''}`,
    android: {
      channelId,
      smallIcon: 'ic_launcher',
      pressAction: { id: 'default' },
      timeoutAfter: 6000,
    },
  });
}

/** Starts always-on wake-word listening behind a microphone foreground service. */
export async function startWakeWordService(): Promise<void> {
  if (!isSupported() || running) return;
  // Microphone first: if it's denied there's no point starting the service.
  const micGranted = await ensureMicPermission();
  if (!micGranted) return;
  const { default: notifee, AndroidImportance } = notifeeApi();
  registerRunnerOnce();
  await notifee.requestPermission(); // POST_NOTIFICATIONS (Android 13+)
  const channelId = await notifee.createChannel({
    id: FG_CHANNEL_ID,
    name: 'FinCoach escuchando',
    importance: AndroidImportance.LOW,
  });
  await notifee.displayNotification({
    id: FG_NOTIF_ID,
    title: 'FinCoach está escuchando',
    body: 'Di: "FinCoach, registra una venta de 20 soles"',
    android: {
      channelId,
      asForegroundService: true,
      ongoing: true,
      colorized: true,
      color: FC.green,
      smallIcon: 'ic_launcher',
      pressAction: { id: 'default' },
    },
  });
}

/** Stops listening and removes the foreground service + its notification. */
export async function stopWakeWordService(): Promise<void> {
  if (!isSupported()) return;
  running = false;
  if (restartTimer) {
    clearTimeout(restartTimer);
    restartTimer = null;
  }
  try {
    vosk().stop();
  } catch {
    /* not started */
  }
  detachListeners();
  const notifee = notifeeApi().default;
  if (stopForegroundTask) {
    stopForegroundTask();
    stopForegroundTask = null;
  }
  await notifee.stopForegroundService();
  await notifee.cancelNotification(FG_NOTIF_ID);
}
