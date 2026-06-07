import { ensureDeviceCredential, adoptDeviceCredential, type Cred } from './session';

// A "recovery code" lets the user move their account to a NEW phone (or recover
// after a factory reset), where the device id changes and automatic recovery
// can't work. The code simply packages this device's credential; pasting it on
// another install adopts that identity, then the data is pulled from the backend.
//
// The code IS the account credential, so it must be treated as a secret — the UI
// tells the user to keep it private.

const PREFIX = 'LUCAS1-';

// Minimal base64 for ASCII payloads (Hermes has no btoa/atob). The credential is
// ASCII (email + derived hex password), so a byte-accurate codec isn't needed.
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function b64encode(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i += 3) {
    const c0 = input.charCodeAt(i);
    const c1 = i + 1 < input.length ? input.charCodeAt(i + 1) : NaN;
    const c2 = i + 2 < input.length ? input.charCodeAt(i + 2) : NaN;
    const e0 = c0 >> 2;
    const e1 = ((c0 & 3) << 4) | (isNaN(c1) ? 0 : c1 >> 4);
    const e2 = isNaN(c1) ? 64 : ((c1 & 15) << 2) | (isNaN(c2) ? 0 : c2 >> 6);
    const e3 = isNaN(c2) ? 64 : c2 & 63;
    out += B64[e0] + B64[e1] + (e2 === 64 ? '=' : B64[e2]) + (e3 === 64 ? '=' : B64[e3]);
  }
  return out;
}

function b64decode(input: string): string {
  const clean = input.replace(/[^A-Za-z0-9+/]/g, '');
  let out = '';
  for (let i = 0; i < clean.length; i += 4) {
    const e0 = B64.indexOf(clean[i]);
    const e1 = B64.indexOf(clean[i + 1]);
    const e2 = B64.indexOf(clean[i + 2]);
    const e3 = B64.indexOf(clean[i + 3]);
    out += String.fromCharCode((e0 << 2) | (e1 >> 4));
    if (e2 !== -1 && i + 2 < clean.length) out += String.fromCharCode(((e1 & 15) << 4) | (e2 >> 2));
    if (e3 !== -1 && i + 3 < clean.length) out += String.fromCharCode(((e2 & 3) << 6) | e3);
  }
  return out;
}

/** This device's recovery code, creating the credential if needed. */
export async function getRecoveryCode(): Promise<string> {
  const cred = await ensureDeviceCredential();
  return PREFIX + b64encode(`${cred.email}\n${cred.password}`);
}

/** Parses a pasted code back into a credential, or null if it's malformed. */
export function parseRecoveryCode(code: string): Cred | null {
  const trimmed = code.trim();
  if (!trimmed.toUpperCase().startsWith(PREFIX)) return null;
  try {
    const payload = b64decode(trimmed.slice(PREFIX.length));
    const [email, password] = payload.split('\n');
    if (!email || !password || !email.includes('@')) return null;
    return { email, password };
  } catch {
    return null;
  }
}

/**
 * Adopts the identity encoded in a recovery code so the next session logs into
 * that account. Returns false if the code is invalid (caller then shows an error
 * and does NOT attempt a restore).
 */
export async function adoptRecoveryCode(code: string): Promise<boolean> {
  const cred = parseRecoveryCode(code);
  if (!cred) return false;
  await adoptDeviceCredential(cred);
  return true;
}
