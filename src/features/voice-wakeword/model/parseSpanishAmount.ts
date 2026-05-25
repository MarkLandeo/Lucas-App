// Vosk's acoustic model returns spoken numbers as Spanish *words*
// ("veinte", "treinta y cinco") — unlike the foreground Google recognizer that
// usually returns digits. So we convert words to a number here. Covers 0–9999,
// which is plenty for a sale/expense amount. Falls back to digits if the
// recognizer happens to emit them.

const UNITS: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5,
  seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
  trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21,
  veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
};

const TENS: Record<string, number> = {
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70,
  ochenta: 80, noventa: 90,
};

const HUNDREDS: Record<string, number> = {
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300,
  cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700,
  ochocientos: 800, novecientos: 900,
};

// "veinte soles", "100 sol" — the currency word marks the real amount, so a
// number right before it wins over stray numbers elsewhere in the phrase.
const SOL_RE = /^sol(es)?$/;

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Vosk's small offline model frequently SPLITS compound numbers it should write
// as one word — "veinticinco" → "veinti cinco", "dieciséis" → "dieci seis" — and
// that wrecks the amount. Re-join those so they match the dictionary. Runs on the
// already accent-stripped, lowercased text. (Standard compounds like "treinta y
// cinco" are handled by the parser's "y" glue, so we leave those alone.)
function joinSplitNumberWords(s: string): string {
  return s
    .replace(/\bdieci\s+(seis|siete|ocho|nueve)\b/g, 'dieci$1')
    .replace(
      /\b(?:veinti|veinte)\s+(un|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)\b/g,
      'veinti$1',
    );
}

// Magnitude of a number word, used to group spoken numbers correctly: a Spanish
// number is written in strictly *descending* magnitude ("ciento veinticinco" =
// 100 > 25). When that order breaks ("dieciseis cinco"), the second word starts
// a new, separate number instead of being wrongly added to the first.
function scaleOf(tok: string): number {
  if (tok === 'mil') return 4;
  if (tok in HUNDREDS) return 3;
  if (tok in TENS) return 2;
  if (tok in UNITS) return 1;
  return 0; // not a number word
}

type Found = { value: number; nearSol: boolean };

/**
 * Returns the numeric amount found in a Spanish phrase, or null if none.
 *
 * Earlier this summed EVERY number word in the sentence, so "vendí un pantalón
 * por cien" became 101 (the article "un") and "dieciséis cinco" became 21. Now
 * it collects each distinct spoken number separately and picks the best one:
 * the number said right before "soles" wins; otherwise the largest (the amount
 * is almost always the biggest number in a short command, and an article "un"
 * = 1 loses).
 */
export function parseSpanishAmount(text: string): number | null {
  const tokens = joinSplitNumberWords(stripAccents(text.toLowerCase()))
    .split(/\s+/)
    .filter(Boolean);

  const numbers: Found[] = [];
  let cur = 0;
  let started = false;
  let lastScale = Infinity;

  function flush(nearSol: boolean) {
    if (started) {
      numbers.push({ value: cur, nearSol });
      cur = 0;
      started = false;
      lastScale = Infinity;
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const next = tokens[i + 1] ?? '';
    const solNext = SOL_RE.test(next);

    // Explicit digits ("100") are a complete number on their own.
    const digit = tok.match(/^\d+(?:[.,]\d+)?$/);
    if (digit) {
      flush(false);
      numbers.push({ value: parseFloat(digit[0].replace(',', '.')), nearSol: solNext });
      continue;
    }

    if (tok === 'y' && started) continue; // glue inside "treinta y cinco"

    const sc = scaleOf(tok);
    if (sc === 0) {
      // A non-number word ends the current run; note if IT is the currency word.
      flush(SOL_RE.test(tok));
      continue;
    }

    if (sc === 4) {
      // "mil": multiply what we have so far (default 1) by 1000.
      cur = (cur === 0 ? 1 : cur) * 1000;
      started = true;
      lastScale = 4;
      if (solNext) flush(true);
      continue;
    }

    // Magnitude didn't strictly decrease → this word belongs to a new number.
    if (started && sc >= lastScale) flush(false);

    cur += sc === 3 ? HUNDREDS[tok] : sc === 2 ? TENS[tok] : UNITS[tok];
    started = true;
    lastScale = sc;
    if (solNext) flush(true);
  }
  flush(false);

  const valid = numbers.filter((n) => n.value > 0);
  if (!valid.length) return null;

  const nearSol = valid.find((n) => n.nearSol);
  const chosen = nearSol ?? valid.reduce((a, b) => (b.value > a.value ? b : a));
  return chosen.value;
}
