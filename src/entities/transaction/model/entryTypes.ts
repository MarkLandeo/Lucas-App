import type { EntryType } from './types';

export const ENTRY_TYPES: EntryType[] = [
  { id: 'venta', emoji: '💵', label: 'Vendí algo', sublabel: 'Entra plata al negocio', sign: 1, target: 'business' },
  { id: 'gasto', emoji: '🛒', label: 'Gasté en el negocio', sublabel: 'Bolsas, luz, transporte', sign: -1, target: 'business' },
  { id: 'casa', emoji: '🏠', label: 'Retiré para mi casa', sublabel: 'Plata para el hogar', sign: -1, target: 'business', toHome: true },
  { id: 'mercaderia', emoji: '📦', label: 'Compré mercadería', sublabel: 'Producto para vender', sign: -1, target: 'business' },
];
