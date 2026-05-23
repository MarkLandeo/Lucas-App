// Downloads the small Spanish Vosk model and lays it out as ./models/model-es,
// which is the path the react-native-vosk Expo plugin reads (app.json) and the
// name passed to loadModel('model-es'). The model (~40MB) is gitignored, so this
// runs once locally and on every CI build before `eas build --local`.
//
// Usage: node scripts/fetch-vosk-model.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, existsSync, rmSync, renameSync, readdirSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

const MODEL_URL = 'https://alphacephei.com/vosk/models/vosk-model-small-es-0.42.zip';
const DEST = join(process.cwd(), 'models', 'model-es');

if (existsSync(DEST) && readdirSync(DEST).length > 0) {
  console.log(`[vosk] Model already present at ${DEST} — skipping.`);
  process.exit(0);
}

const tmp = mkdtempSync(join(tmpdir(), 'vosk-'));
const zipPath = join(tmp, 'model.zip');

console.log(`[vosk] Downloading ${MODEL_URL} ...`);
const res = await fetch(MODEL_URL);
if (!res.ok) {
  console.error(`[vosk] Download failed: HTTP ${res.status}`);
  process.exit(1);
}
await pipeline(Readable.fromWeb(res.body), createWriteStream(zipPath));

console.log('[vosk] Extracting ...');
if (process.platform === 'win32') {
  execFileSync('powershell', ['-NoProfile', '-Command',
    `Expand-Archive -LiteralPath '${zipPath}' -DestinationPath '${tmp}' -Force`], { stdio: 'inherit' });
} else {
  execFileSync('unzip', ['-q', zipPath, '-d', tmp], { stdio: 'inherit' });
}

// The zip extracts to a folder like "vosk-model-small-es-0.42" — find it and
// move it to ./models/model-es so loadModel('model-es') resolves.
const extracted = readdirSync(tmp).find((d) => d.startsWith('vosk-model'));
if (!extracted) {
  console.error('[vosk] Could not find extracted model folder.');
  process.exit(1);
}
mkdirSync(join(process.cwd(), 'models'), { recursive: true });
if (existsSync(DEST)) rmSync(DEST, { recursive: true, force: true });
renameSync(join(tmp, extracted), DEST);
rmSync(tmp, { recursive: true, force: true });
console.log(`[vosk] Model ready at ${DEST}`);
