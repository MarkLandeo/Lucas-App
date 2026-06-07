import { ENTRY_TYPES } from '@entities/transaction';
import type { EntryType } from '@entities/transaction';
import { parseSpanishAmount, normalizePhonetics } from '@features/voice-wakeword';
import type { ParsedVoiceData } from '../ui/VoiceModal';

function removeAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Verbs that move money OUT for spending vs. verbs that move money TO the home
// stash. Kept apart so "gasté" (spend) and "retiré" (set aside) classify
// differently. "pag[aeo]" also catches "pagando".
const SPEND_VERB_RE = /\b(gast[aeo]\w*|gastar\w*|pagu\w*|pag[aeo]\w*|pagar\w*|compr[aeo]\w*|comprar\w*|us[eé]\w*|usar\w*)\b/;
const RETIRO_VERB_RE = /\b(retir[aeo]\w*|retirar\w*|saqu[eé]\w*|sac[ae]\w*|apart[aeo]\w*|separ[aeo]\w*)\b/;

// Money leaving the home stash ("gasté de la casa", "saqué del hogar").
const FROM_HOME_RE = /\b(de|del)\s+(?:la\s+|mi\s+|nuestra\s+)?(?:casa|hogar)\b/;
const PARA_CASA_RE = /\bpara\s+(?:la\s+|el\s+|mi\s+|tu\s+|su\s+|nuestra\s+|nuestro\s+)?(?:casa|hogar)\b/;
// Everyday/personal-life things a household expense is for — so "pagué la luz",
// "gasté con amigos", "compré medicina" become home expenses, not business ones.
const HOME_LIFE_RE =
  /\b(luz|agua|recibo|internet|wifi|cable|comida|almuerzo|desayuno|cena|amig\w*|familia|hij\w*|esposa|esposo|salud|medicina|farmacia|doctor|m[eé]dic\w*|pastilla|remedio|ocio|fiesta|cine|cerveza|trago|salida|paseo|ropa|colegio|escuela|pensi[oó]n)\b/;

const MERCADERIA_RE = /\b(mercaderi\w*|stock|inventario|proveedor|repuse|reabastec\w*|surt\w*)\b/;
const VENTA_RE = /\b(vend[aieo]\w*|cobr[aeo]\w*|ingres[aeo]\w*|recib[ai]\w*|venta|ingreso)\b/;

export function parseVoiceText(text: string): ParsedVoiceData | null {
  // Run the phonetic middleware first so misheard verbs and contractions
  // ("di les" → "10 soles") are fixed, then resolve the amount with the shared
  // Spanish parser so decimals said as "diez con cuarenta" / "10 con 40" and
  // multi-number phrases ("3 blusas por 25 soles" → 25) are handled correctly.
  const norm = normalizePhonetics(text);

  const amountNum = parseSpanishAmount(norm);
  if (amountNum == null || amountNum <= 0) return null;
  const amount = String(amountNum);

  let type: EntryType;
  const id = (i: string) => ENTRY_TYPES.find((t) => t.id === i)!;
  if (FROM_HOME_RE.test(norm) && (SPEND_VERB_RE.test(norm) || RETIRO_VERB_RE.test(norm))) {
    type = id('gasto_casa'); // gasté/saqué de la casa
  } else if (SPEND_VERB_RE.test(norm) && (PARA_CASA_RE.test(norm) || HOME_LIFE_RE.test(norm))) {
    type = id('gasto_casa'); // gasté para la casa / pagué la luz / gasté con amigos
  } else if (RETIRO_VERB_RE.test(norm)) {
    type = id('casa'); // retiré/aparté para la casa
  } else if (MERCADERIA_RE.test(norm)) {
    type = id('mercaderia');
  } else if (SPEND_VERB_RE.test(norm)) {
    type = id('gasto'); // business expense
  } else if (VENTA_RE.test(norm)) {
    type = id('venta');
  } else {
    type = id('venta');
  }

  const FILLER = /\b(soles?|vendi\w*|gast[aeo]\w*|compr[aeo]\w*|retir[aeo]\w*|saqu[eé]\w*|sac[ae]\w*|pagu\w*|pag[aeo]\w*|cobr[aeo]\w*|ingres[aeo]\w*|recib[ai]\w*|por|de|en|para|al|a|el|la|los|las|un|una|unos|unas|mi|me|hogar|casa)\b/gi;
  const note = removeAccents(text)
    .replace(/\d+(?:[.,]\d+)?/g, '')
    .replace(FILLER, ' ')
    .replace(/\s+/g, ' ')
    .trim() || undefined;

  return { type, amount, note };
}
