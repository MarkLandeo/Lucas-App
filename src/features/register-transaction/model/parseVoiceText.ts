import { ENTRY_TYPES } from '@entities/transaction';
import type { EntryType } from '@entities/transaction';
import type { ParsedVoiceData } from '../ui/VoiceModal';

export function parseVoiceText(text: string): ParsedVoiceData | null {
  const lower = text.toLowerCase().trim();

  const amountMatch = lower.match(/(\d+(?:[.,]\d+)?)/);
  if (!amountMatch) return null;
  const amount = amountMatch[1].replace(',', '.');

  let type: EntryType;
  if (/\b(retir[eé]|saqué|saque|para\s+(?:mi\s+)?casa|para\s+el\s+hogar)\b/.test(lower)) {
    type = ENTRY_TYPES.find((t) => t.id === 'casa')!;
  } else if (/\b(mercader[ií]a|mercader[ií]|stock|inventario|proveedor|repuse)\b/.test(lower)) {
    type = ENTRY_TYPES.find((t) => t.id === 'mercaderia')!;
  } else if (/\b(gast[eé]|pagu[eé]|compr[eé]|gasto)\b/.test(lower)) {
    type = ENTRY_TYPES.find((t) => t.id === 'gasto')!;
  } else {
    // default: venta (vendí, cobré, ingresó, or unrecognized)
    type = ENTRY_TYPES.find((t) => t.id === 'venta')!;
  }

  const FILLER = /\b(soles?|s\/|vendí|gasté|compré|retiré|saqué|pagué|cobré|ingresé|por|de|en|para|al|a|el|la|los|las|un|una|unos|unas|mi|me)\b/gi;
  const note = text
    .replace(/\d+(?:[.,]\d+)?/g, '')
    .replace(FILLER, ' ')
    .replace(/\s+/g, ' ')
    .trim() || undefined;

  return { type, amount, note };
}
