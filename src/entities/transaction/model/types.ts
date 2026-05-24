export type EntryTypeId = 'venta' | 'gasto' | 'casa' | 'mercaderia' | 'gasto_casa';

export type EntryType = {
  id: EntryTypeId;
  emoji: string;
  label: string;
  sublabel: string;
  sign: 1 | -1;
  // Which "wallet" the amount moves against: the business cash box or the
  // household (home) wallet. Only `gasto_casa` spends from the household.
  target: 'business' | 'household';
  toHome?: boolean;
  fromHome?: boolean;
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
