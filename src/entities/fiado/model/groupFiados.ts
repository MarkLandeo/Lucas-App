import type { Fiado } from './store';

// Groups a person's fiados so "Juan", "juan" and "JUAN " all land in one account
// (the QA requirement): debts must be summed per client, not scattered into
// duplicate rows. Matching is case-, accent- and whitespace-insensitive.
function normalize(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // drop accents
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export type FiadoGroup = {
  key: string; // normalized person, used as a stable identifier
  person: string; // display name (the most recent original casing)
  fiados: Fiado[]; // every movement for this person, newest first
  pending: Fiado[]; // still-owed movements
  totalOwed: number; // sum of the pending amounts
  lastTimestamp: number; // newest movement, for sorting
};

/**
 * Folds a flat fiado list into one group per client. Groups are ordered by who
 * owes the most (then most recent), and within a group movements are listed
 * newest-first so the drill-down reads chronologically.
 */
export function groupFiadosByPerson(fiados: Fiado[]): FiadoGroup[] {
  const map = new Map<string, FiadoGroup>();

  for (const f of fiados) {
    const key = normalize(f.person);
    let g = map.get(key);
    if (!g) {
      g = { key, person: f.person.trim(), fiados: [], pending: [], totalOwed: 0, lastTimestamp: 0 };
      map.set(key, g);
    }
    g.fiados.push(f);
    if (!f.paid) {
      g.pending.push(f);
      g.totalOwed += f.amount;
    }
    // Keep the most recently used spelling as the display name.
    if (f.timestamp >= g.lastTimestamp) {
      g.lastTimestamp = f.timestamp;
      g.person = f.person.trim();
    }
  }

  for (const g of map.values()) {
    g.fiados.sort((a, b) => b.timestamp - a.timestamp);
    g.pending.sort((a, b) => b.timestamp - a.timestamp);
  }

  return [...map.values()].sort(
    (a, b) => b.totalOwed - a.totalOwed || b.lastTimestamp - a.lastTimestamp,
  );
}
