import { ENTRY_TYPES } from '@entities/transaction';
import type { EntryType } from '@entities/transaction';
import type { ParsedVoiceData } from '../ui/VoiceModal';

// \b no funciona con caracteres acentuados (é, í, ú), por eso normalizamos primero
function removeAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function parseVoiceText(text: string): ParsedVoiceData | null {
  const lower = text.toLowerCase().trim();
  const norm = removeAccents(lower);

  const amountMatch = lower.match(/(\d+(?:[.,]\d+)?)/);
  if (!amountMatch) return null;
  const amount = amountMatch[1].replace(',', '.');

  let type: EntryType;
  if (/\b(retire|saque|para\s+(mi\s+)?casa|para\s+el\s+hogar)\b/.test(norm)) {
    type = ENTRY_TYPES.find((t) => t.id === 'casa')!;
  } else if (/\b(mercaderia|mercaderi|stock|inventario|proveedor|repuse)\b/.test(norm)) {
    type = ENTRY_TYPES.find((t) => t.id === 'mercaderia')!;
  } else if (/\b(gaste|pague|compre|gasto|pago)\b/.test(norm)) {
    type = ENTRY_TYPES.find((t) => t.id === 'gasto')!;
  } else if (/\b(vendi|cobre|ingrese|recibi|venta)\b/.test(norm)) {
    type = ENTRY_TYPES.find((t) => t.id === 'venta')!;
  } else {
    type = ENTRY_TYPES.find((t) => t.id === 'venta')!;
  }

  const FILLER = /\b(soles?|vendi|gaste|compre|retire|saque|pague|cobre|ingrese|por|de|en|para|al|a|el|la|los|las|un|una|unos|unas|mi|me)\b/gi;
  const note = removeAccents(text)
    .replace(/\d+(?:[.,]\d+)?/g, '')
    .replace(FILLER, ' ')
    .replace(/\s+/g, ' ')
    .trim() || undefined;

  return { type, amount, note };
}
