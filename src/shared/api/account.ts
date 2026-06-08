import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearSession, markSignedOut } from './session';
import { resetSyncCaches } from './sync';
import { useUserStore } from '@entities/user';
import { useHistoryStore } from '@entities/transaction';
import { useFiadoStore } from '@entities/fiado';
import { useBalanceStore } from '@entities/balance';

// Account-level lifecycle that spans every store. Kept here (alongside restore)
// rather than inside a single store so logout can wipe ALL of them — and the
// device's auth state — in one atomic call.

// Every AsyncStorage key the app owns. Removing the credential + registration
// flag is what actually "signs the device out": without them the next launch
// can't silently re-claim the backend account. The persisted Zustand stores are
// also reset in memory below so the UI updates immediately.
const OWNED_KEYS = [
  'lucas-device-cred',
  'lucas-auth-token',
  'lucas-device-registered',
  'lucas-sync-outbox',
  'lucas-tx-idmap',
  'lucas-fiado-idmap',
  'lucas-user',
  'lucas-history',
  'lucas-fiados',
  'lucas-balance',
];

/**
 * Logs the user out: drops the auth session, sets the signed-out guard (so the
 * app won't auto-recover this device's account on the next launch), clears all
 * local data + credentials, and resets every store in memory. After this the app
 * should route the user to Splash/onboarding.
 */
export async function logout(): Promise<void> {
  // 1. Stop and forget the network session, and remember that this was a
  //    deliberate logout so App.tsx skips the automatic restore.
  await clearSession();
  await markSignedOut();
  resetSyncCaches();

  // 2. Remove every persisted key (credentials, token, queue, id maps, stores).
  try {
    await AsyncStorage.multiRemove(OWNED_KEYS);
  } catch {
    // Best-effort: even if a key fails to remove, the in-memory reset below
    // still clears what the user sees, and the keys are overwritten on next use.
  }

  // 3. Reset the in-memory stores so the UI reflects the clean slate at once.
  useHistoryStore.getState().clear();
  useFiadoStore.getState().clear();
  useBalanceStore.getState().reset();
  useUserStore.getState().resetAll();
}
