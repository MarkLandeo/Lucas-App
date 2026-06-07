import { PermissionsAndroid, Platform, Vibration } from 'react-native';
import { ENTRY_TYPES } from '@entities/transaction';
import { FC } from '@shared/config';
import { parseWakeCommand, hasWakeWord, startsWithWakeWord, type WakeCommand } from './parseWakeCommand';
import { parseFiadoCommand, type FiadoCommand } from './parseFiadoCommand';
import { recordEntry, recordFiado } from './recordEntry';
import { captureWithGoogle, cancelGoogleCapture } from './googleCapture';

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

const FG_NOTIF_ID = 'lucas-listening';
const FG_CHANNEL_ID = 'lucas-listening';
const TOAST_CHANNEL_ID = 'lucas-events';
const MODEL_NAME = 'model-es';

// Diagnostic only: surface what Vosk hears / what Google returns via
// notifications. Kept OFF in normal use — when true it would notify on speech and
// spam the tray, which also defeats the wake-word privacy guarantee. Flip on
// locally only to debug the background path on a real device.
const DEBUG_VOICE = false;

type Sub = { remove: () => void };

let runnerRegistered = false;
let listeners: Sub[] = [];
let modelLoaded = false;
let running = false;
// True while Google owns the microphone during a two-step command capture, so
// Vosk neither restarts nor reacts to its own trailing transcripts.
let capturing = false;
let stopForegroundTask: (() => void) | null = null;

function errText(err: unknown): string {
  const m = err instanceof Error ? err.message : String(err);
  return m ? m.slice(0, 140) : 'Error desconocido.';
}

// Short buzz the instant we hand the mic to Google, so the user knows exactly
// when to start speaking (a notification alone arrives with visible latency).
function vibrate(): void {
  try {
    Vibration.vibrate(250);
  } catch {
    /* device has no vibrator */
  }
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
          'Lucas necesita el micrófono para escucharte y registrar tus ventas y gastos por voz.',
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

  // 2) Start open-vocabulary recognition (no grammar). A fixed grammar can't
  // capture everyday words (luz, amigos), product names or people's names — which
  // the NLU classification and the Fiados feature ("fié azúcar a doña Rosario")
  // depend on. The small ES model handles free speech; parseSpanishAmount still
  // resolves the amount from the words.
  try {
    await V.start({});
    running = true;
  } catch (err) {
    running = false;
    // eslint-disable-next-line no-console
    console.warn('[wakeword] start failed:', err);
    await notifyError(`No pude iniciar el micrófono. (${errText(err)})`);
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
  if (!running || capturing) return;
  if (restartTimer) return;
  restartTimer = setTimeout(async () => {
    restartTimer = null;
    if (!running || capturing) return;
    try {
      await vosk().start({});
    } catch {
      /* will retry on next event */
    }
    // Shorter gap than before (was 400ms): less dead time between listens means
    // fewer missed "Lucas" wake words.
  }, 150);
}

// De-dup so onResult + onFinalResult (or a quick restart) can't register the
// same utterance twice.
let lastCmdKey = '';
let lastCmdAt = 0;
let lastHeardAt = 0;
let lastCaptureAt = 0;

/**
 * A Vosk transcript from the always-on listener. Vosk only does WAKE-WORD
 * detection reliably; the command itself — above all a NEW customer's name — is
 * far better captured by the online Google recognizer. So:
 *   • one-breath "Lucas, vendí 20" (a full, parseable command) → record from
 *     Vosk right away: fast and works offline, and
 *   • bare "Lucas" (the user paused) → hand the mic to Google to capture the
 *     command with the SAME precision as the in-app mic (new names included).
 */
async function handleTranscript(text: string): Promise<void> {
  if (capturing) return; // Google owns the mic; ignore Vosk's trailing echoes
  const phrase = (text || '').trim();
  if (!phrase) return;
  // PASSIVE until the user opens a command with "Lucas". Everything below this
  // line — processing AND notifications — only runs for phrases that BEGIN with
  // the wake word, so ambient conversation is never processed, notified, or
  // logged (the privacy + no-spam guarantee).
  if (!startsWithWakeWord(phrase)) return;
  // DIAGNOSTIC (off by default): only after the wake word, never on ambient speech.
  void notifyDebug(`Vosk oyó: ${phrase}`);

  // Wake word but no full command in the same breath → two-step Google capture.
  if (!parseFiadoCommand(phrase) && !parseWakeCommand(phrase)) {
    if (Date.now() - lastCaptureAt < 3000) return; // throttle ambient re-triggers
    lastCaptureAt = Date.now();
    await startCommandCapture();
    return;
  }

  await recordFromText(phrase);
}

/**
 * Pauses Vosk, hands the microphone to Google for one command capture using the
 * SAME config as the in-app mic (so precision matches), records the result via
 * the normal write path, then resumes Vosk. Falls back to a "say it again" nudge
 * if Google returns nothing (e.g. offline), so the user can repeat it in one
 * breath for Vosk to catch.
 */
async function startCommandCapture(): Promise<void> {
  if (capturing || !running) return;
  capturing = true;
  try {
    vosk().stop();
  } catch {
    /* not started */
  }
  if (restartTimer) {
    clearTimeout(restartTimer);
    restartTimer = null;
  }
  vibrate(); // immediate hands-free cue so the user knows when to speak
  await notifyListening();
  // Give Android a beat to release the mic from Vosk before Google grabs it,
  // otherwise the recognizer can come back "busy" or capture garbled audio.
  await new Promise((r) => setTimeout(r, 500));

  let heard: string | null = null;
  try {
    heard = await captureWithGoogle();
  } catch {
    heard = null;
  }
  capturing = false;
  // If the service was torn down mid-capture (e.g. the in-app mic opened), stop
  // here: don't record, notify, or restart Vosk — the foreground mic owns it now.
  if (!running) return;
  // DIAGNOSTIC: did Google run, and what did it hear?
  void notifyDebug(`Google oyó: ${heard ?? '(nada / falló)'}`, true);

  if (heard) {
    // Prepend the wake word so the shared parsers (which require it) accept the
    // Google-captured command, which the user spoke without repeating "Lucas".
    await recordFromText(`lucas ${heard}`);
  } else if (Date.now() - lastHeardAt > 4000) {
    lastHeardAt = Date.now();
    await notifyRetry();
  }

  if (running) {
    try {
      await vosk().start({});
    } catch {
      /* will retry on next event */
    }
  }
}

/** Parses a full phrase (Vosk one-breath, or 'lucas ' + Google text) into a
 *  movement and records it, with de-dup so the same utterance can't land twice. */
async function recordFromText(phrase: string): Promise<void> {
  // Credit sales are checked first ("Lucas, fié 10 de azúcar a doña Rosario")
  // so the "fiar" verb isn't misread as a normal expense.
  const fiado = parseFiadoCommand(phrase);
  if (fiado) {
    const key = `fiado:${fiado.amount}:${fiado.person ?? ''}:${fiado.product ?? ''}`;
    const now = Date.now();
    if (key === lastCmdKey && now - lastCmdAt < 4000) return;
    lastCmdKey = key;
    lastCmdAt = now;
    await recordFiado(fiado.amount, fiado.person, fiado.product);
    await notifyFiado(fiado);
    return;
  }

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
      name: 'Lucas registros',
      importance: AndroidImportance.HIGH,
    });
    await notifee.displayNotification({
      title: '🎙️ Te escuché, pero no entendí el monto',
      body: `"${phrase}" — di, por ejemplo, "Lucas, vendí 20 soles".`,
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

// Shown the moment Vosk hears "Lucas" and hands the mic to Google, so the
// user knows it's their turn to speak the movement.
async function notifyListening(): Promise<void> {
  try {
    const { default: notifee, AndroidImportance } = notifeeApi();
    const channelId = await notifee.createChannel({
      id: TOAST_CHANNEL_ID,
      name: 'Lucas registros',
      importance: AndroidImportance.HIGH,
      vibration: true,
    });
    await notifee.displayNotification({
      title: '🎤 Te escucho…',
      body: 'Dime el movimiento, por ejemplo: "fié 20 a Luis".',
      android: {
        channelId,
        smallIcon: 'ic_launcher',
        pressAction: { id: 'default' },
        timeoutAfter: 8000,
      },
    });
  } catch {
    /* notifications are best-effort */
  }
}

// TEMPORARY diagnostic notification (see DEBUG_VOICE). Vosk lines are throttled
// (ambient speech is constant); Google lines are forced (rare and important).
let lastDebugAt = 0;
async function notifyDebug(line: string, force = false): Promise<void> {
  if (!DEBUG_VOICE) return;
  if (!force && Date.now() - lastDebugAt < 2500) return;
  lastDebugAt = Date.now();
  try {
    const { default: notifee, AndroidImportance } = notifeeApi();
    const channelId = await notifee.createChannel({
      id: TOAST_CHANNEL_ID,
      name: 'Lucas registros',
      importance: AndroidImportance.HIGH,
    });
    await notifee.displayNotification({
      title: '🔎 Diagnóstico de voz',
      body: line,
      android: {
        channelId,
        smallIcon: 'ic_launcher',
        pressAction: { id: 'default' },
        timeoutAfter: 5000,
      },
    });
  } catch {
    /* notifications are best-effort */
  }
}

// Google returned nothing usable (no speech, or offline). Nudge the user to
// repeat it in one breath, which Vosk can still catch without internet.
async function notifyRetry(): Promise<void> {
  try {
    const { default: notifee, AndroidImportance } = notifeeApi();
    const channelId = await notifee.createChannel({
      id: TOAST_CHANNEL_ID,
      name: 'Lucas registros',
      importance: AndroidImportance.HIGH,
    });
    await notifee.displayNotification({
      title: '🤔 No te entendí',
      body: 'Repítelo de corrido, por ejemplo: "Lucas, fié 20 soles a Luis".',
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
      name: 'Lucas registros',
      importance: AndroidImportance.HIGH,
    });
    await notifee.displayNotification({
      title: '⚠️ No pude activar la escucha por voz',
      body: detail ?? 'Apaga y vuelve a encender "Escuchar Lucas" en Perfil.',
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

async function notifyFiado(fiado: FiadoCommand): Promise<void> {
  const { default: notifee, AndroidImportance } = notifeeApi();
  const channelId = await notifee.createChannel({
    id: TOAST_CHANNEL_ID,
    name: 'Lucas registros',
    importance: AndroidImportance.HIGH,
    vibration: true,
  });
  const who = fiado.person ?? 'Cliente';
  await notifee.displayNotification({
    title: `📒 Fiado anotado`,
    body: `${who} debe S/${fiado.amount}${fiado.product ? ` · ${fiado.product}` : ''}`,
    android: {
      channelId,
      smallIcon: 'ic_launcher',
      pressAction: { id: 'default' },
      timeoutAfter: 6000,
    },
  });
}

async function notifySuccess(cmd: WakeCommand): Promise<void> {
  const { default: notifee, AndroidImportance } = notifeeApi();
  const type = ENTRY_TYPES.find((t) => t.id === cmd.typeId);
  const label = type?.label ?? 'Movimiento';
  const channelId = await notifee.createChannel({
    id: TOAST_CHANNEL_ID,
    name: 'Lucas registros',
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
    name: 'Lucas escuchando',
    importance: AndroidImportance.LOW,
  });
  await notifee.displayNotification({
    id: FG_NOTIF_ID,
    title: 'Lucas está escuchando',
    body: 'Di "Lucas", espera el aviso y habla: "fié 20 a Luis"',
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
  capturing = false;
  // Release Google's mic if a background capture is in flight, so the in-app mic
  // (which is why we're stopping) gets the microphone to itself.
  cancelGoogleCapture();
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
