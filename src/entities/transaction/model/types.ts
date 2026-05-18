export type EntryTypeId = 'venta' | 'gasto' | 'casa' | 'mercaderia';

export type EntryType = {
  id: EntryTypeId;
  emoji: string;
  label: string;
  sublabel: string;
  sign: 1 | -1;
  target: 'business';
  toHome?: boolean;
};

export type HistoryItem = {
  type: EntryTypeId;
  emoji: string;
  label: string;
  detail: string;
  amount: number;
  sign: 1 | -1;
};

export type HistoryDay = {
  day: string;
  items: HistoryItem[];
  total: number;
};
