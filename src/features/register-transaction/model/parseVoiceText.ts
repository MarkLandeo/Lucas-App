import { ENTRY_TYPES } from '@entities/transaction';
import type { EntryType } from '@entities/transaction';
import type { ParsedVoiceData } from '../ui/VoiceModal';

function removeAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Spending the money already set aside for home ("gasté 30 de la casa",
// "saqué 20 del hogar"). The "de/del ... casa/hogar" phrase (money FROM the home
// wallet) plus a spend verb separates it from a withdrawal "para la casa" (money
// going TO the home wallet), so it must be checked before CASA below.
const GASTO_CASA_FROM_RE = /\b(de|del)\s+(?:la\s+|mi\s+|nuestra\s+)?(?:casa|hogar)\b/;
const SPEND_VERB_RE = /\b(gast[aeo]\w*|gastar\w*|pagu\w*|pag[aeo]\w*|compr[aeo]\w*|saqu[eé]\w*|sac[ae]\w*|retir[aeo]\w*|us[eé]\w*)\b/;

// "casa" must be checked first: a withdrawal for the home is a more specific
// signal than a generic verb like "compré" or "gasté" that might co-occur.
const CASA_RE = /\b(retir[aeo]\w*|saqu[eé]\w*|sac[ae]\w*|para\s+(?:la|mi|tu|su|nuestra)\s+casa|para\s+casa|para\s+(?:el|mi|tu|su|nuestro)?\s*hogar)\b/;
const MERCADERIA_RE = /\b(mercaderi\w*|stock|inventario|proveedor|repuse|reabastec\w*|surt\w*)\b/;
const GASTO_RE = /\b(gast[aeo]\w*|pagu\w*|pag[aeo]\w*|compr[aeo]\w*|gasto|pago)\b/;
const VENTA_RE = /\b(vend[aieo]\w*|cobr[aeo]\w*|ingres[aeo]\w*|recib[ai]\w*|venta|ingreso)\b/;

export function parseVoiceText(text: string): ParsedVoiceData | null {
  const lower = text.toLowerCase().trim();
  const norm = removeAccents(lower);

  const amountMatch = lower.match(/(\d+(?:[.,]\d+)?)/);
  if (!amountMatch) return null;
  const amount = amountMatch[1].replace(',', '.');

  let type: EntryType;
  if (GASTO_CASA_FROM_RE.test(norm) && SPEND_VERB_RE.test(norm)) {
    type = ENTRY_TYPES.find((t) => t.id === 'gasto_casa')!;
  } else if (CASA_RE.test(norm)) {
    type = ENTRY_TYPES.find((t) => t.id === 'casa')!;
  } else if (MERCADERIA_RE.test(norm)) {
    type = ENTRY_TYPES.find((t) => t.id === 'mercaderia')!;
  } else if (GASTO_RE.test(norm)) {
    type = ENTRY_TYPES.find((t) => t.id === 'gasto')!;
  } else if (VENTA_RE.test(norm)) {
    type = ENTRY_TYPES.find((t) => t.id === 'venta')!;
  } else {
    type = ENTRY_TYPES.find((t) => t.id === 'venta')!;
  }

  const FILLER = /\b(soles?|vendi\w*|gast[aeo]\w*|compr[aeo]\w*|retir[aeo]\w*|saqu[eé]\w*|sac[ae]\w*|pagu\w*|pag[aeo]\w*|cobr[aeo]\w*|ingres[aeo]\w*|recib[ai]\w*|por|de|en|para|al|a|el|la|los|las|un|una|unos|unas|mi|me|hogar|casa)\b/gi;
  const note = removeAccents(text)
    .replace(/\d+(?:[.,]\d+)?/g, '')
    .replace(FILLER, ' ')
    .replace(/\s+/g, ' ')
    .trim() || undefined;

  return { type, amount, note };
}
