import { isFiadoText, extractFiadoParts } from '@entities/fiado';
import { parseSpanishAmount } from './parseSpanishAmount';
import { hasWakeWord } from './parseWakeCommand';

export type FiadoCommand = {
  amount: number;
  person?: string;
  product?: string;
};

/**
 * Parses a background phrase into a credit sale, but ONLY if it has the wake
 * word, is about fiar, and carries an amount — e.g. "FinCoach, fié 10 de azúcar
 * a doña Rosario". Returns null otherwise so the service can fall through to the
 * normal transaction parser.
 */
export function parseFiadoCommand(text: string): FiadoCommand | null {
  if (!hasWakeWord(text)) return null;
  if (!isFiadoText(text)) return null;

  const amount = parseSpanishAmount(text);
  if (amount == null || amount <= 0) return null;

  // Drop the wake word before pulling out the person, so "fincoach" can't be
  // mistaken for part of a name. Mirrors WAKE_RE's tolerance for mishearings.
  const withoutWake = text.replace(/\bfi[nm][\s-]?[ckqg]\w*/i, ' ');
  const { person, product } = extractFiadoParts(withoutWake);
  return { amount, person, product };
}
