import { Platform } from 'react-native';
import * as Application from 'expo-application';

// A hardware identifier that SURVIVES an uninstall/reinstall, so a wiped device
// can re-derive the same backend account and recover its data. On Android,
// ANDROID_ID is stable for a given (app signing key + device) — it only changes
// on a factory reset or if the APK is signed with a different key. That's exactly
// why consistent EAS signing matters: a debug build (different keystore) would
// produce a different id and break automatic recovery.
//
// Returns null on iOS / emulators without an id, where callers fall back to the
// previous random-credential behavior.
export function getStableDeviceId(): string | null {
  if (Platform.OS !== 'android') return null;
  try {
    const id = Application.getAndroidId();
    return id && id.length > 0 ? id : null;
  } catch {
    return null;
  }
}
