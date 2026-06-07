// Phonetic dictionary middleware. Spanish speech-to-text — above all the small
// offline Vosk model — routinely mishears the short command verbs ("vendí" →
// "veinte", "gasté" → "hasta", "fié" → "fe") and sometimes swallows a number
// into a contraction ("10 soles" → "di les"). This intercepts the RAW
// transcript and rewrites those confusions BEFORE the amount/intent extractors
// run, so the rest of the pipeline sees a clean command.
//
// Two safety rules keep it from corrupting good input:
//   1. Verb corrections apply ONLY to the command-verb slot — the first word
//      after the optional "Lucas". A number word like "veinte" or "diez" said
//      anywhere else (as the amount) is never rewritten into a verb.
//   2. A number-looking verb candidate ("veinte", "diez", "20") is only treated
//      as a misheard verb when ANOTHER number is left in the phrase to be the
//      amount — otherwise it's kept as the amount.

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Token form of the wake word (mirrors WAKE_RE in parseWakeCommand).
const WAKE_TOKEN_RE = /^lu[ckg]a[sz]?$/;

// Misheard single tokens → the canonical verb they should have been. Applied
// only at the verb slot, so everyday lookalikes elsewhere are untouched.
const VERB_MAP: Record<string, string> = {};
function addVerb(canonical: string, variants: string[]): void {
  for (const v of variants) VERB_MAP[v] = canonical;
}
// "fié" (credit sale)
addVerb('fie', [
  'fiet', 'fiat', 'fe', 'fiel', 'fies', 'fes', 'fie', 'fia', 'fio', 'fije',
  'fue', 'fui', 'frie', 'pie', 'cie', 'lie', 'rie', 'bien', 'diez', 'cien',
  'fin', 'fit', 'file', 'flip', 'fix', 'si',
]);
// "vendí" (sale). "cobre" is deliberately NOT here: cobrar is a legitimate
// income verb already classified as a sale, so rewriting it would flip intent.
addVerb('vendi', [
  'veinte', '20', 'bendi', 'bandi', 'rendi', 'tendi', 'pendi', 'venci',
  'menti', 'senti', 'vendi', 'vende', 'vendo', 'venda', 'vendido',
]);
// "gasté" (business expense)
addVerb('gaste', [
  'paste', 'raste', 'caste', 'haste', 'baste', 'laste', 'desgaste', 'gaste',
  'gasto', 'gasta', 'gastar', 'gazte', 'hazte', 'hasta',
]);
// "compré" (purchase). "cobre" / "corte" excluded: "cobré" is income, not a buy.
addVerb('compre', [
  'rompe', 'sombre', 'cumple', 'ponche', 'compre', 'compra', 'compro', 'comprar',
]);

// Misheard TWO-word sequences → canonical verb. Also applied only at the verb slot.
const PHRASE_MAP: Record<string, string> = {
  'si es': 'fie',
  'y es': 'fie',
  'fui a': 'fie',
  'ven di': 'vendi',
  'ven y': 'vendi',
  'buen di': 'vendi',
  'buen dia': 'vendi',
  'ya este': 'gaste',
  'las de': 'gaste',
  'vas de': 'gaste',
  'con pre': 'compre',
  'con re': 'compre',
  'pon pre': 'compre',
  'con fe': 'compre',
  'como pre': 'compre',
};

function scaleOf(tok: string): number {
  if (/^\d+(?:[.,]\d+)?$/.test(tok)) return 1;
  if (/^dieci/.test(tok) || /^veinti/.test(tok)) return 1;
  // A loose check is fine here; the real number parser does the precise work.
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
 * common acoustic confusions (verb mishears at the command slot + the "di les"
 * → "10 soles" numeric rescue). Safe to run on text with or without "Lucas".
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

  // Verb-slot correction: the first content word after the optional wake word.
  let i = 0;
  if (WAKE_TOKEN_RE.test(keys[i])) i++;
  if (i < keys.length) {
    const two = i + 1 < keys.length ? `${keys[i]} ${keys[i + 1]}` : '';
    const twoCanon = two ? PHRASE_MAP[two] : undefined;
    const oneCanon = VERB_MAP[keys[i]];
    if (twoCanon) {
      keys.splice(i, 2, twoCanon);
    } else if (oneCanon) {
      const candidateIsNumber = isNumberish(keys[i]);
      const hasOtherNumber = keys.slice(i + 1).some(isNumberish);
      // Keep a number candidate as the amount unless another number can be it.
      if (!candidateIsNumber || hasOtherNumber) keys[i] = oneCanon;
    }
  }

  return keys.join(' ');
}
