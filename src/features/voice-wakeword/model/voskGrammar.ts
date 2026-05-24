// Restricting Vosk to a small grammar (instead of open-vocabulary dictation) is
// what makes always-on listening viable: far less CPU/battery and much higher
// accuracy on the few phrases we care about. '[unk]' lets anything off-grammar
// map to "unknown" instead of being forced onto a real word (avoids false hits).
//
// The wake word "FinCoach" is English-ish; the Spanish acoustic model hears it as
// roughly "fin couch", so we bias both spellings.
export const VOSK_GRAMMAR: string[] = [
  // wake word (+ how the Spanish model tends to mishear it)
  'fincoach', 'fin coach', 'fin couch', 'fin cosh',
  // command verbs that don't pick a type (default to venta)
  'registra', 'registrar', 'anota', 'anotar', 'apunta', 'apuntar',
  // action verbs / nouns (mirror parseVoiceText keyword families)
  'venta', 'vendi', 'vendido', 'cobre', 'ingreso', 'recibi',
  'gasto', 'gaste', 'gastado', 'compre', 'pague', 'pago',
  'mercaderia', 'stock', 'inventario', 'proveedor',
  'retire', 'saque', 'casa', 'hogar',
  // glue words
  'por', 'de', 'del', 'para', 'en', 'mi', 'el', 'la', 'los', 'las',
  'un', 'una', 'soles', 'sol', 'y',
  // numbers 0-29
  'cero', 'un', 'uno', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis',
  'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce',
  'quince', 'dieciseis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
  'veintiuno', 'veintidos', 'veintitres', 'veinticuatro', 'veinticinco',
  'veintiseis', 'veintisiete', 'veintiocho', 'veintinueve',
  // tens, hundreds, thousand
  'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta',
  'noventa', 'cien', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos',
  'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos',
  'mil',
  // catch-all for everything else
  '[unk]',
];
