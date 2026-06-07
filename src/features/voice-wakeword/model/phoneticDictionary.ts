// Phonetic command-verb normalizer. Spanish speech-to-text — above all the small
// offline Vosk model — routinely mishears the four command verbs that open a
// Lucas command ("vendí" → "veinte", "gasté" → "hasta", "fié" → "fe"/"fiel") and
// sometimes swallows a number into a contraction ("10 soles" → "di les").
//
// We used to keep a hand-maintained dictionary of every misspelling, which did
// not scale. Instead we now FUZZY-MATCH the command-verb slot against the four
// canonical verbs using Levenshtein distance, so new mishearings are tolerated
// automatically without growing a list.
//
// Safety rules that keep it from corrupting good input:
//   1. Fuzzy matching evaluates ONLY the verb slot — the first content word after
//      the optional "Lucas" (plus, when that word is a tiny acoustic fragment,
//      its concatenation with the next word, e.g. "ven di" → "vendi"). A noun or
//      number said anywhere else is never rewritten.
//   2. A number-looking candidate ("veinte", "diez", "20") is only treated as a
//      misheard verb when ANOTHER number remains in the phrase to be the amount.
//   3. One mandatory hardcoded rule survives the fuzzy step: a leading "veinte" /
//      "20" is forced to "vendí" — the STT confuses these constantly and the edit
//      distance is too large for fuzzy matching to catch it (still subject to #2).
//   4. "cobr…" (cobrar = income) is never fuzzed: it sits 2 edits from "compre"
//      and rewriting it would silently flip an income into an expense.

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Canonical (accent-stripped) forms of the four command verbs. These are the
// only strings the verb slot is matched against.
const CANON_VERBS = ['fie', 'vendi', 'gaste', 'compre'] as const;

// Token form of the wake word (mirrors WAKE_RE in parseWakeCommand).
const WAKE_TOKEN_RE = /^lu[ckg]a[sz]?$/;

// Income verb that collides with "compre" under edit distance — protected (#4).
const COBRAR_RE = /^cobr/;

// Levenshtein (edit) distance between two short strings. Classic two-row DP;
// the words here are tiny so this is effectively free.
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[b.length];
}

type VerbMatch = { canon: string; dist: number };

// Best canonical verb for a candidate token, or null when none is close enough.
// Accepts a match only when it is within 2 edits AND at least 50% similar — tight
// enough to reject ordinary nouns, loose enough to catch the real mishearings
// ("fe", "fiel", "hasta", "rompe", and the "si es" → "sies" concatenation).
function matchVerb(candidate: string): VerbMatch | null {
  if (!candidate) return null;
  let best: VerbMatch | null = null;
  for (const v of CANON_VERBS) {
    const dist = levenshtein(candidate, v);
    if (!best || dist < best.dist) best = { canon: v, dist };
  }
  if (!best) return null;
  const ratio = 1 - best.dist / Math.max(candidate.length, best.canon.length);
  return best.dist <= 2 && ratio >= 0.5 ? best : null;
}

// Loose "is this a number word/digit?" check, used to protect amounts (#2) and to
// tell a real decimal connector from an unrelated "con". The precise work is done
// by parseSpanishAmount; here we only need a yes/no.
function scaleOf(tok: string): number {
  if (/^\d+(?:[.,]\d+)?$/.test(tok)) return 1;
  if (/^dieci/.test(tok) || /^veinti/.test(tok)) return 1;
  const NUMS = /^(cero|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|doscientos|trescientos|cuatrocientos|quinientos|seiscientos|setecientos|ochocientos|novecientos|mil)$/;
  return NUMS.test(tok) ? 1 : 0;
}
function isNumberish(tok?: string): boolean {
  return !!tok && scaleOf(tok) > 0;
}

// Per-token key: lowercase, accent-stripped, edge punctuation removed. Inner
// punctuation is kept so a decimal like "10,40" / "10.40" stays one token.
function keyOf(tok: string): string {
  return tok.replace(/^[^\wñ]+|[^\wñ]+$/g, '');
}

/**
 * Cleans a raw Spanish transcript: lowercases, strips accents, and rewrites the
 * common acoustic confusions (fuzzy verb correction at the command slot + the
 * "di les" → "10 soles" numeric rescue). Safe to run with or without "Lucas".
 */
export function normalizePhonetics(input: string): string {
  const keys = stripAccents((input || '').toLowerCase())
    .split(/\s+/)
    .map(keyOf)
    .filter(Boolean);
  if (!keys.length) return '';

  // Global numeric rescue: Vosk turns "10 soles" into "di les" (no digits left,
  // so the amount can't be found). Put the number back wherever it appears.
  for (let i = 0; i < keys.length - 1; i++) {
    if (keys[i] === 'di' && keys[i + 1] === 'les') {
      keys.splice(i, 2, '10', 'soles');
    }
  }

  // Locate the verb slot: the first content word after the optional wake word.
  let i = 0;
  if (WAKE_TOKEN_RE.test(keys[i])) i++;
  if (i >= keys.length) return keys.join(' ');

  const slot = keys[i];
  const otherNumberAfter = keys.slice(i + 1).some(isNumberish);

  // Rule #3 — mandatory hardcoded exception. "veinte"/"20" at the slot is almost
  // always a misheard "vendí"; fuzzy matching can't reach it. Only rewrite when
  // another number is left to be the amount (rule #2), else keep it as the value.
  if ((slot === 'veinte' || slot === '20') && otherNumberAfter) {
    keys[i] = 'vendi';
    return keys.join(' ');
  }

  // Rule #4 — never fuzz an income verb into a purchase.
  if (COBRAR_RE.test(slot)) return keys.join(' ');

  // Fuzzy correction. Prefer a two-word concatenation ("ven di" → "vendi") when
  // it lands closer than the single token ("si es" → "sies" → "fie").
  const single = matchVerb(slot);
  const joined = i + 1 < keys.length ? matchVerb(slot + keys[i + 1]) : null;

  if (joined && (!single || joined.dist < single.dist)) {
    keys.splice(i, 2, joined.canon);
    return keys.join(' ');
  }
  if (single) {
    // Rule #2: keep a number candidate as the amount unless another number exists.
    if (!isNumberish(slot) || otherNumberAfter) keys[i] = single.canon;
  }
  return keys.join(' ');
}
