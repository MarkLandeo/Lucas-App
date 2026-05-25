// Shared parsing for credit-sale ("fiado") voice commands, used by both the
// in-app mic and the background wake-word service. It only extracts the WORDS
// (intent, product, person) — the amount is parsed by the caller (digits in-app,
// Spanish number words for Vosk) and passed in.

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// "fié / fio / fiar / fiado / al crédito / me debe / queda debiendo"
const FIADO_RE = /\b(fi[eé]\w*|fio\w*|fiar|fiad\w*|al\s+credito|me\s+debe|queda\s+debiendo|debe\s+pagar)\b/;

/** True when the phrase is about giving/selling something on credit. */
export function isFiadoText(text: string): boolean {
  return FIADO_RE.test(stripAccents(text.toLowerCase()));
}

function clean(s: string): string {
  return s
    .replace(/\d+(?:[.,]\d+)?/g, ' ')
    .replace(/\b(soles?|sol|por|de|del|la|el|los|las|un|una)\b/gi, ' ')
    .replace(/[.,;]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export type FiadoParts = { product?: string; person?: string };

// The debtor is introduced by a preposition: "a Juan", "para Rosa", colloquial
// "pa' Lucía". We take the LAST one in the phrase so an earlier "a"/"para" inside
// a product ("crema para manos a Rosa") doesn't swallow the name.
/**
 * Pulls the product and the person out of a fiado phrase. Works on the original
 * (cased) text so a name like "doña Rosario" keeps its capitalization.
 *   "Fié 10 de azúcar a doña Rosario" → { product: 'azúcar', person: 'doña Rosario' }
 *   "Fié 20 a Juan"                   → { person: 'Juan' }
 *   "Fié 15 para Rosa"                → { person: 'Rosa' }
 * Speech recognition often drops the standalone "a", so the in-app flow shows
 * these as an editable form — this only needs to be a good first guess.
 */
export function extractFiadoParts(text: string): FiadoParts {
  const t = text.trim();

  // Person: everything after the LAST person preposition. The greedy `[^]*`
  // prefix backtracks to the final "a"/"para", so "crema para manos a Rosa"
  // yields "Rosa", not "manos a Rosa".
  let person: string | undefined;
  const pm = t.match(/^[^]*\s(?:a|para|pa'?)\s+([^]+)$/i);
  if (pm) person = clean(pm[1]);

  // Product: "de <product> a/para …" or "de <product>" at the end.
  let product: string | undefined;
  const pr = t.match(/\bde\s+(.+?)(?:\s+(?:a|para|pa'?)\s+|$)/i);
  if (pr) product = clean(pr[1]);

  return {
    product: product || undefined,
    person: person || undefined,
  };
}
