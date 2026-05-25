import type { EntryTypeId } from './types';

// Spending categories — a SECOND axis on top of the entry type. The type says
// what KIND of movement it is (venta/gasto/…); the category says what the money
// was FOR (comida, salud, …), which is what powers the "cuánto gasté en cada
// cosa" breakdown the user asked for. Only expenses carry a category.
export type EntryCategoryId =
  | 'mercaderia'
  | 'comida'
  | 'servicios'
  | 'transporte'
  | 'salud'
  | 'hogar'
  | 'ocio'
  | 'negocio'
  | 'otros';

export type EntryCategory = {
  id: EntryCategoryId;
  emoji: string;
  label: string;
  color: string; // used for the breakdown bars
};

export const ENTRY_CATEGORIES: EntryCategory[] = [
  { id: 'mercaderia', emoji: '📦', label: 'Mercadería', color: '#2D6A4F' },
  { id: 'negocio', emoji: '🏪', label: 'Negocio', color: '#0EA5E9' },
  { id: 'comida', emoji: '🍽️', label: 'Comida', color: '#F97316' },
  { id: 'servicios', emoji: '💡', label: 'Servicios', color: '#CA8A04' },
  { id: 'transporte', emoji: '🚌', label: 'Transporte', color: '#7C3AED' },
  { id: 'salud', emoji: '💊', label: 'Salud', color: '#DC2626' },
  { id: 'hogar', emoji: '🏠', label: 'Hogar', color: '#16A34A' },
  { id: 'ocio', emoji: '🎉', label: 'Ocio', color: '#DB2777' },
  { id: 'otros', emoji: '📌', label: 'Otros', color: '#52525B' },
];

export const CATEGORY_BY_ID: Record<EntryCategoryId, EntryCategory> = Object.fromEntries(
  ENTRY_CATEGORIES.map((c) => [c.id, c]),
) as Record<EntryCategoryId, EntryCategory>;

// Keyword → category, so a voice command or a scanned receipt can be filed
// automatically ("gasté 20 en pasajes" → transporte). Order matters: the first
// family whose keyword appears wins.
const KEYWORDS: Array<{ id: EntryCategoryId; re: RegExp }> = [
  { id: 'comida', re: /\b(comida|almuerzo|desayuno|cena|menu|men[uú]|restaurante|pan|fruta|verdura|carne|pollo|comer|abarrote)\w*/i },
  { id: 'servicios', re: /\b(luz|agua|internet|telefono|tel[eé]fono|recibo|gas|alquiler|renta|wifi|cable|servicio)\w*/i },
  { id: 'transporte', re: /\b(pasaje|taxi|combi|gasolina|transporte|micro|bus|mototaxi|flete|movilidad|peaje)\w*/i },
  { id: 'salud', re: /\b(medicina|medicament|farmacia|botica|doctor|salud|pastilla|jarabe|vitamina|ampolla|inyecci[oó]n|remedio|clinica|cl[ií]nica|hospital|dentista)\w*/i },
  { id: 'ocio', re: /\b(cine|fiesta|cerveza|trago|salida|juego|ocio|paseo|bar|discoteca|netflix|amig)\w*/i },
  { id: 'mercaderia', re: /\b(mercaderi|stock|inventario|proveedor|producto|surtido|reabastec)\w*/i },
  { id: 'hogar', re: /\b(casa|hogar|limpieza|detergente|cocina|mueble)\w*/i },
];

/**
 * Best-guess category for a movement from its words and type. Used as the
 * default in the manual picker and to auto-file voice/receipt entries. Returns
 * null for income (ventas don't carry a spending category).
 */
export function detectCategory(
  typeId: EntryTypeId,
  text?: string,
): EntryCategoryId | null {
  if (typeId === 'venta') return null;

  const t = (text ?? '').toLowerCase();
  for (const { id, re } of KEYWORDS) {
    if (re.test(t)) return id;
  }

  // Fall back to the entry type when no keyword matched.
  if (typeId === 'mercaderia') return 'mercaderia';
  if (typeId === 'casa' || typeId === 'gasto_casa') return 'hogar';
  return 'otros';
}
