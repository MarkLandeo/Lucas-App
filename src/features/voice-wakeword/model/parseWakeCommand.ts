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

// "FinCoach" through a Spanish acoustic model lands all over the place: "fin
// coach", "fin cosh", "fin cuch", "fin gauche", "fin que", "fim coch"… It's an
// English-ish word, so the small offline model rarely spells it the same way
// twice. Match "fin"/"fim" + a following c/k/q/g word to catch the common
// mishearings without firing on ordinary Spanish ("fin de semana" → no match).
const WAKE_RE = /\bfi[nm][\s-]?[ckqg]\w*/;

// Mirrors parseVoiceText so wake-word commands classify the same way as the
// in-app modal: spend verbs vs. set-aside verbs, plus home/personal cues that
// make a movement a household expense instead of a business one.
const SPEND_VERB_RE = /\b(gast\w*|pagu\w*|pag\w*|compr\w*|us\w*)\b/;
const RETIRO_VERB_RE = /\b(retir\w*|saqu\w*|sac\w*|apart\w*|separ\w*)\b/;
const FROM_HOME_RE = /\b(de|del)\s+(?:la\s+|mi\s+|nuestra\s+)?(?:casa|hogar)\b/;
const PARA_CASA_RE = /\bpara\s+(?:la\s+|el\s+|mi\s+|tu\s+|su\s+|nuestra\s+|nuestro\s+)?(?:casa|hogar)\b/;
const HOME_LIFE_RE =
  /\b(luz|agua|recibo|internet|wifi|cable|comida|almuerzo|desayuno|cena|amig\w*|familia|hij\w*|esposa|esposo|salud|medicina|farmacia|doctor|medic\w*|pastilla|remedio|ocio|fiesta|cine|cerveza|trago|salida|paseo|ropa|colegio|escuela|pension)\b/;
const MERCADERIA_RE = /\b(mercaderi\w*|stock|inventario|proveedor)\b/;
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
  if (FROM_HOME_RE.test(norm) && (SPEND_VERB_RE.test(norm) || RETIRO_VERB_RE.test(norm))) {
    typeId = 'gasto_casa';
  } else if (SPEND_VERB_RE.test(norm) && (PARA_CASA_RE.test(norm) || HOME_LIFE_RE.test(norm))) {
    typeId = 'gasto_casa';
  } else if (RETIRO_VERB_RE.test(norm)) {
    typeId = 'casa';
  } else if (MERCADERIA_RE.test(norm)) {
    typeId = 'mercaderia';
  } else if (SPEND_VERB_RE.test(norm)) {
    typeId = 'gasto';
  } else {
    typeId = 'venta';
  }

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
