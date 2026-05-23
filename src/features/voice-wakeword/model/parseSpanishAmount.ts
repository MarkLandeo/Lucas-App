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

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/**
 * Returns the numeric amount found in a Spanish phrase, or null if none.
 * Prefers explicit digits ("20"); otherwise sums the number words.
 */
export function parseSpanishAmount(text: string): number | null {
  const digit = text.match(/\d+(?:[.,]\d+)?/);
  if (digit) return parseFloat(digit[0].replace(',', '.'));

  const tokens = stripAccents(text.toLowerCase()).split(/\s+/).filter(Boolean);
  let total = 0;
  let current = 0;
  let matched = false;

  for (const tok of tokens) {
    if (tok === 'y') continue;
    if (tok === 'mil') {
      current = current === 0 ? 1 : current;
      total += current * 1000;
      current = 0;
      matched = true;
    } else if (tok in HUNDREDS) {
      current += HUNDREDS[tok];
      matched = true;
    } else if (tok in TENS) {
      current += TENS[tok];
      matched = true;
    } else if (tok in UNITS) {
      current += UNITS[tok];
      matched = true;
    }
  }

  if (!matched) return null;
  return total + current;
}
