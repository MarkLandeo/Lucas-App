import type { EntryTypeId } from '@entities/transaction';
import { parseSpanishAmount } from './parseSpanishAmount';

export type WakeCommand = {
  typeId: EntryTypeId;
  amount: number;
  note?: string;
};

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// "FinCoach" through a Spanish acoustic model lands near "fin coach" / "fincoach".
const WAKE_RE = /\bfin[\s-]?co\w*/;

// Type families mirror parseVoiceText so voice-by-wake-word classifies the same
// way as the in-app modal. "casa" is checked first (most specific intent).
const CASA_RE = /\b(retir\w*|saqu\w*|sac\w*|casa|hogar)\b/;
const MERCADERIA_RE = /\b(mercaderi\w*|stock|inventario|proveedor)\b/;
const GASTO_RE = /\b(gast\w*|pagu\w*|pag\w*|compr\w*)\b/;
const VENTA_RE = /\b(vend\w*|cobr\w*|ingres\w*|recib\w*|venta)\b/;

const FILLER_RE =
  /\b(fin|coach|fincoach|soles?|sol|por|de|para|mi|y|vend\w*|gast\w*|compr\w*|retir\w*|saqu\w*|sac\w*|pagu\w*|pag\w*|cobr\w*|ingres\w*|recib\w*|casa|hogar|mercaderi\w*|stock|inventario|proveedor)\b/g;

/**
 * Parses a recognized phrase into a transaction, but ONLY if it starts with the
 * wake word and carries an amount. Returns null otherwise so the service ignores
 * ambient speech.
 */
export function parseWakeCommand(text: string): WakeCommand | null {
  const norm = stripAccents(text.toLowerCase()).trim();
  if (!WAKE_RE.test(norm)) return null;

  const amount = parseSpanishAmount(norm);
  if (amount == null || amount <= 0) return null;

  let typeId: EntryTypeId;
  if (CASA_RE.test(norm)) typeId = 'casa';
  else if (MERCADERIA_RE.test(norm)) typeId = 'mercaderia';
  else if (GASTO_RE.test(norm)) typeId = 'gasto';
  else typeId = 'venta';

  const note =
    norm
      .replace(WAKE_RE, ' ')
      .replace(/\d+(?:[.,]\d+)?/g, ' ')
      .replace(FILLER_RE, ' ')
      .replace(/\s+/g, ' ')
      .trim() || undefined;

  return { typeId, amount, note };
}
