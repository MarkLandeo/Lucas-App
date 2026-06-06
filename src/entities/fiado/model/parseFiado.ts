// Shared parsing for credit-sale ("fiado") voice commands, used by both the
// in-app mic and the background wake-word service. It only extracts the WORDS
// (intent, product, person) — the amount is parsed by the caller (digits in-app,
// Spanish number words for Vosk) and passed in.

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Real "fiar" conjugations + the verb being misheard, plus other ways of saying
// "on credit". We enumerate the actual forms (fie/fia/fio/fian/fiaste/…) instead
// of a loose "fi*" so everyday lookalikes — fiesta, fiel, fiebre, fierro — don't
// get logged as credit sales. (Text is accent-stripped first, so "fié"→"fie".)
//
// Speech-to-text very often mangles "fié" into short lookalikes — fe, fee, fes,
// fies. We add those as WHOLE words: the \b boundary keeps them from matching
// inside "fiesta"/"fiel"/"fiebre"/"fierro" (a letter follows, so no boundary),
// so we recover the credit-sale intent without the old false positives.
const FIADO_RE =
  /\b(fe|fee|fes|fie|fies|fia|fias|fio|fian|fiamos|fiaste|fiaron|fiando|fiar|fiad\w*|a\s+credito|al\s+credito|me\s+deb\w*|te\s+deb\w*|nos\s+deb\w*|queda\s+debiendo|debe\s+pagar)\b/;

/** True when the phrase is about giving/selling something on credit. */
export function isFiadoText(text: string): boolean {
  return FIADO_RE.test(stripAccents(text.toLowerCase()));
}

// Words that are never part of a product or a person's name: the fiar verb and
// its pronouns, currency words, articles/prepositions, and spoken number words
// (Vosk returns the amount as words like "veinte", which must not leak into the
// name). Compared against the accent-stripped, lowercased form of each token.
const JUNK_WORDS = new Set([
  // fiar verb forms (incl. the short mishearings) + leading pronouns
  'fe', 'fee', 'fes', 'fie', 'fies', 'fia', 'fias', 'fio', 'fian', 'fiamos',
  'fiaste', 'fiaron', 'fiando', 'fiar', 'fiado', 'fiada', 'fiados', 'fiadas',
  'le', 'les', 'me', 'te', 'nos',
  // currency + glue
  'soles', 'sol', 'por', 'de', 'del', 'la', 'el', 'los', 'las', 'y',
  // spoken numbers
  'cero', 'un', 'uno', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete',
  'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince',
  'veinte', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta',
  'noventa', 'cien', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos',
  'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos', 'mil',
]);

// Removes amounts, currency, articles, the fiar verb and spoken numbers from a
// substring, keeping the words that name a product or a person (in their
// ORIGINAL casing/accents, so "doña Rosario" survives intact).
function clean(s: string): string {
  return s
    .split(/\s+/)
    .map((w) => w.replace(/^[¿¡"'(]+|[.,;:!?"')]+$/g, '')) // strip attached punctuation
    .filter((w) => {
      const k = stripAccents(w.toLowerCase());
      if (!k) return false;
      if (/\d/.test(k)) return false; // any token with digits (20, S/20)
      if (/^dieci/.test(k) || /^veinti/.test(k)) return false; // dieciséis, veinticinco
      return !JUNK_WORDS.has(k);
    })
    .join(' ')
    .trim();
}

export type FiadoParts = { product?: string; person?: string };

// The debtor is introduced by a preposition: "a Juan", "para Rosa", colloquial
// "pa' Lucía". We take the LAST one in the phrase so an earlier "a"/"para" inside
// a product ("crema para manos a Rosa") doesn't swallow the name.
const PERSON_PREP_RE = /^[^]*\s(?:a|para|pa'?)\s+([^]+)$/i;

/**
 * Pulls the product and the person out of a fiado phrase. Works on the original
 * (cased) text so a name like "doña Rosario" keeps its capitalization.
 *   "Fié 10 de azúcar a doña Rosario" → { product: 'azúcar', person: 'doña Rosario' }
 *   "Fié 20 a Juan"                   → { person: 'Juan' }
 *   "Fié 15 para Rosa"                → { person: 'Rosa' }
 *   "Fié 20 soles Luis"              → { person: 'Luis' }  (recognizer dropped "a")
 * Speech recognition very often drops the standalone "a", so when no preposition
 * is found we fall back to whatever words are left after removing the verb, the
 * amount, the currency and the product. The in-app flow shows the result as an
 * editable form, so this only needs to be a good first guess.
 */
export function extractFiadoParts(text: string): FiadoParts {
  const t = text.trim();

  // Person via an explicit preposition (the common, clean case): "… a Juan".
  let person: string | undefined;
  const pm = t.match(PERSON_PREP_RE);
  if (pm) person = clean(pm[1]) || undefined;

  // Product introduced by "de <product>" (up to the person preposition or end).
  let product: string | undefined;
  const pr = t.match(/\bde\s+(.+?)(?:\s+(?:a|para|pa'?)\s+|$)/i);
  if (pr) {
    const chunk = clean(pr[1]);
    const words = chunk ? chunk.split(/\s+/) : [];
    if (person || words.length <= 1) {
      // Person already known (or product is a single word) → whole chunk is product.
      product = chunk || undefined;
    } else {
      // No explicit "a" but the chunk has several words: the recognizer almost
      // certainly dropped the preposition ("de azúcar Juan"). Treat the LAST word
      // as the debtor and the rest as the product → azúcar / Juan.
      person = words[words.length - 1];
      product = words.slice(0, -1).join(' ') || undefined;
    }
  }

  // Last-resort fallback: no "de <product>" and no preposition ("…soles Luis").
  // Strip the verb, amount, number words and currency; the final leftover word
  // is the most likely name.
  if (!person) {
    const cand = clean(t);
    if (cand) person = cand.split(/\s+/).pop();
  }

  return { product, person };
}
