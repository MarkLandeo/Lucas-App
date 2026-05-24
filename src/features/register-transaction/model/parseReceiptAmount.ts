// Turns raw OCR text from a receipt photo into the amount to register.
// Peruvian receipts write the figure as "TOTAL S/ 45.00", "TOTAL: 45,00",
// "IMPORTE TOTAL 45.00", etc. Strategy:
//   1) Prefer the amount on a line that mentions TOTAL (ignoring SUB TOTAL).
//   2) Otherwise fall back to the largest value that looks like money (has cents).
// Returns null when nothing usable is found so the UI can ask for a manual entry.

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Converts a raw numeric token ("1.234,50", "1,234.50", "45.00", "45") to a
// number, figuring out which separator is the decimal one.
function toNumber(raw: string): number | null {
  let s = raw.replace(/\s/g, '');
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');

  if (lastDot !== -1 && lastComma !== -1) {
    // Both present: the right-most separator is the decimal point.
    const decimal = lastDot > lastComma ? '.' : ',';
    const thousands = decimal === '.' ? ',' : '.';
    s = s.split(thousands).join('').replace(decimal, '.');
  } else if (lastComma !== -1) {
    // A single comma is a decimal sep only when 2 digits follow it.
    s = s.length - lastComma - 1 === 2 ? s.replace(',', '.') : s.replace(/,/g, '');
  } else if (lastDot !== -1) {
    // A single dot with 3 trailing digits is a thousands sep (e.g. "1.234").
    if (s.length - lastDot - 1 === 3) s = s.replace(/\./g, '');
  }

  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

// Money with cents, optionally prefixed by S/ — used for the safe fallback so we
// don't mistake a quantity or RUC for the amount.
const MONEY_WITH_CENTS = /(?:s\/\.?\s*)?(\d{1,3}(?:[.,]\d{3})*[.,]\d{2})\b/gi;
// Any number, used only on a line we already know mentions TOTAL.
const ANY_NUMBER = /(?:s\/\.?\s*)?(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?)\b/gi;

function maxMatch(line: string, re: RegExp): number | null {
  let best: number | null = null;
  for (const m of line.matchAll(re)) {
    const n = toNumber(m[1]);
    if (n != null && n > 0 && (best == null || n > best)) best = n;
  }
  return best;
}

export function parseReceiptAmount(text: string | null | undefined): number | null {
  if (!text) return null;
  const lines = text.split(/\r?\n/);

  // 1) A line that says TOTAL (but not SUBTOTAL).
  let totalLineAmount: number | null = null;
  for (const line of lines) {
    const l = stripAccents(line).toLowerCase();
    if (!/\btotal\b/.test(l)) continue;
    if (/sub\s*-?\s*total/.test(l)) continue;
    const n = maxMatch(line, ANY_NUMBER);
    if (n != null && (totalLineAmount == null || n > totalLineAmount)) totalLineAmount = n;
  }
  if (totalLineAmount != null) return totalLineAmount;

  // 2) Largest money-with-cents value anywhere on the receipt.
  let fallback: number | null = null;
  for (const line of lines) {
    const n = maxMatch(line, MONEY_WITH_CENTS);
    if (n != null && (fallback == null || n > fallback)) fallback = n;
  }
  return fallback;
}
