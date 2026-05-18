import type { HistoryDay } from './types';

export const HISTORY_DATA: HistoryDay[] = [
  {
    day: 'Hoy — Viernes 2 de mayo',
    items: [
      { type: 'venta', emoji: '💵', label: 'Vendí algo', detail: '3 blusas · 10:32 am', amount: 25, sign: 1 },
      { type: 'gasto', emoji: '🛒', label: 'Gasté en negocio', detail: 'Bolsas · 9:15 am', amount: 15, sign: -1 },
      { type: 'venta', emoji: '💵', label: 'Vendí algo', detail: 'Ropa niños · 8:40 am', amount: 80, sign: 1 },
    ],
    total: 90,
  },
  {
    day: 'Ayer — Jueves 1 de mayo',
    items: [
      { type: 'venta', emoji: '💵', label: 'Vendí algo', detail: 'Casacas · 4:10 pm', amount: 120, sign: 1 },
      { type: 'casa', emoji: '🏠', label: 'Retiré para casa', detail: 'Mercado · 11:00 am', amount: 50, sign: -1 },
    ],
    total: 70,
  },
  {
    day: 'Miércoles 30 de abril',
    items: [
      { type: 'venta', emoji: '💵', label: 'Vendí algo', detail: 'Polos · 3:20 pm', amount: 45, sign: 1 },
      { type: 'mercaderia', emoji: '📦', label: 'Compré mercadería', detail: 'Proveedor · 7:00 am', amount: 200, sign: -1 },
      { type: 'venta', emoji: '💵', label: 'Vendí algo', detail: 'Pantalones · 1:15 pm', amount: 60, sign: 1 },
    ],
    total: -95,
  },
];
