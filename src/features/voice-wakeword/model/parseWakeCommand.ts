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

// "FinCoach" through a Spanish acoustic model lands near "fin coach" / "fin cosh"
// / "fin cuch". Match "fin" + any c-word so the wake word still triggers despite
// the model's accent on the English-ish word.
const WAKE_RE = /\bfin[\s-]?c\w*/;

// Spending money already set aside for home ("gasté 30 de la casa"): the
// "de/del ... casa/hogar" phrase plus a spend verb, checked before CASA below so
// it isn't swallowed by the bare "casa" keyword.
const GASTO_CASA_FROM_RE = /\b(de|del)\s+(?:la\s+|mi\s+|nuestra\s+)?(?:casa|hogar)\b/;
const SPEND_VERB_RE = /\b(gast\w*|pagu\w*|pag\w*|compr\w*|saqu\w*|sac\w*|retir\w*|us\w*)\b/;

// Type families mirror parseVoiceText so voice-by-wake-word classifies the same
// way as the in-app modal. "casa" is checked first (most specific intent).
const CASA_RE = /\b(retir\w*|saqu\w*|sac\w*|casa|hogar)\b/;
const MERCADERIA_RE = /\b(mercaderi\w*|stock|inventario|proveedor)\b/;
const GASTO_RE = /\b(gast\w*|pagu\w*|pag\w*|compr\w*)\b/;
const VENTA_RE = /\b(vend\w*|cobr\w*|ingres\w*|recib\w*|venta)\b/;

const FILLER_RE =
  /\b(fin|coach|fincoach|registr\w*|anot\w*|apunt\w*|tal|cosa|soles?|sol|por|de|del|para|en|al|mi|un|una|unos|unas|el|la|los|las|y|vend\w*|gast\w*|compr\w*|retir\w*|saqu\w*|sac\w*|pagu\w*|pag\w*|cobr\w*|ingres\w*|recib\w*|casa|hogar|mercaderi\w*|stock|inventario|proveedor)\b/g;

// Spoken number words, removed from the note so a misheard "dieciséis cinco"
// doesn't end up as the description of the movement.
const NUMBER_WORDS_RE =
  /\b(cero|uno?|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci\w+|veinti\w+|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|doscientos|trescientos|cuatrocientos|quinientos|seiscientos|setecientos|ochocientos|novecientos|mil)\b/g;

/** True when the phrase contains the "FinCoach" wake word (however the model
 * spelled it). Lets the service tell "user tried to command us" from ambient
 * speech, so it can give feedback when a command is heard but not understood. */
export function hasWakeWord(text: string): boolean {
  return WAKE_RE.test(stripAccents(text.toLowerCase()));
}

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
  if (GASTO_CASA_FROM_RE.test(norm) && SPEND_VERB_RE.test(norm)) typeId = 'gasto_casa';
  else if (CASA_RE.test(norm)) typeId = 'casa';
  else if (MERCADERIA_RE.test(norm)) typeId = 'mercaderia';
  else if (GASTO_RE.test(norm)) typeId = 'gasto';
  else typeId = 'venta';

  const note =
    norm
      .replace(WAKE_RE, ' ')
      .replace(/\d+(?:[.,]\d+)?/g, ' ')
      .replace(NUMBER_WORDS_RE, ' ')
      .replace(FILLER_RE, ' ')
      .replace(/\s+/g, ' ')
      .trim() || undefined;

  return { typeId, amount, note };
}
