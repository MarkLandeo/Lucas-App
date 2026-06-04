// Backend integration config.
//
// The app is LOCAL-FIRST: every screen keeps working from its persisted Zustand
// store even if these calls fail or the phone is offline. The backend is only a
// best-effort mirror of what the user writes, so nothing here can break the UI.

export const API_URL = 'https://fincoach-backend-iavi.onrender.com';

// Master switch. Set to false to fully disable all network sync (the app then
// stays 100% local, exactly as it worked before the backend existed).
export const SYNC_ENABLED = true;

// TEMPORARY: console logs for every backend request/auth step so we can verify
// the app ↔ backend ↔ DB round-trip. Set to false (or delete) once confirmed.
export const SYNC_DEBUG = true;
