import { useState, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { ScreenHeader } from '@widgets/ScreenHeader';
import { FilterPills, type HistoryFilter } from '@features/filter-history';
import { EditTransactionModal } from '@features/edit-transaction';
import {
  ENTRY_TYPES,
  CATEGORY_BY_ID,
  useHistoryStore,
  type EntryTypeId,
  type Transaction,
} from '@entities/transaction';

function passesFilter(type: EntryTypeId, filter: HistoryFilter): boolean {
  if (filter === 'todo') return true;
  if (filter === 'ventas') return type === 'venta';
  if (filter === 'gastos') return type === 'gasto' || type === 'mercaderia';
  if (filter === 'casa') return type === 'casa' || type === 'gasto_casa';
  return false;
}

function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayLabel(ts: number): string {
  const today = new Date();
  const d = new Date(ts);
  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (isSameDay(d, today)) return 'Hoy';
  if (isSameDay(d, yesterday)) return 'Ayer';
  return d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
}

function timeLabel(ts: number): string {
  return new Date(ts).toLocaleTimeString('es-PE', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

type DayBucket = {
  key: string;
  label: string;
  items: Transaction[];
  total: number;
};

function groupByDay(txs: Transaction[]): DayBucket[] {
  const map = new Map<string, DayBucket>();
  for (const tx of txs) {
    const k = dayKey(tx.timestamp);
    if (!map.has(k)) {
      map.set(k, { key: k, label: dayLabel(tx.timestamp), items: [], total: 0 });
    }
    const bucket = map.get(k)!;
    bucket.items.push(tx);
    const entry = ENTRY_TYPES.find((e) => e.id === tx.type);
    const sign = entry?.sign ?? 1;
    bucket.total += sign * tx.amount;
  }
  return Array.from(map.values());
}

export function HistorialPage() {
  const [filter, setFilter] = useState<HistoryFilter>('todo');
  const [editing, setEditing] = useState<Transaction | null>(null);
  const transactions = useHistoryStore((s) => s.transactions);

  const days = useMemo(() => {
    const filtered = transactions.filter((t) => passesFilter(t.type, filter));
    return groupByDay(filtered);
  }, [transactions, filter]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <ScreenHeader title="Historial" subtitle="Toca un registro para editarlo o borrarlo" />
      <FilterPills active={filter} onChange={setFilter} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        {days.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📝</Text>
            <Text style={styles.emptyTitle}>Aún no has anotado nada</Text>
            <Text style={styles.emptySub}>
              Cuando registres una venta, gasto o retiro va a aparecer aquí.
            </Text>
          </View>
        ) : (
          days.map((day) => (
            <View key={day.key} style={{ marginBottom: 18 }}>
              <Text style={styles.dayLabel}>{day.label}</Text>
              <View style={styles.card}>
                {day.items.map((tx, i) => {
                  const entry = ENTRY_TYPES.find((e) => e.id === tx.type);
                  const sign = entry?.sign ?? 1;
                  return (
                    <Pressable
                      key={tx.id}
                      onPress={() => setEditing(tx)}
                      style={({ pressed }) => [
                        styles.item,
                        pressed && { backgroundColor: FC.borderSoft },
                        i < day.items.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: FC.borderSoft,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.itemIcon,
                          {
                            backgroundColor:
                              sign > 0
                                ? FC.greenTint
                                : tx.type === 'casa' || tx.type === 'gasto_casa'
                                ? '#FEF3C7'
                                : '#F1F5F9',
                          },
                        ]}
                      >
                        <Text style={{ fontSize: 18 }}>{entry?.emoji ?? '•'}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemLabel}>{entry?.label ?? tx.type}</Text>
                        <Text style={styles.itemDetail}>
                          {[
                            tx.category ? CATEGORY_BY_ID[tx.category]?.label : null,
                            tx.note,
                            timeLabel(tx.timestamp),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.itemAmount,
                          { color: sign > 0 ? FC.greenScore : FC.ink },
                        ]}
                      >
                        {sign > 0 ? '+' : '−'}S/{tx.amount.toFixed(2)}
                      </Text>
                    </Pressable>
                  );
                })}
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>TOTAL {day.label.toUpperCase()}</Text>
                  <Text
                    style={[
                      styles.totalAmount,
                      { color: day.total >= 0 ? FC.greenScore : FC.red },
                    ]}
                  >
                    {day.total >= 0 ? '+' : '−'}S/{Math.abs(day.total).toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
      <EditTransactionModal tx={editing} onClose={() => setEditing(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: FC.bg },
  content: { paddingHorizontal: 18, paddingBottom: 24 },
  dayLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: FC.inkSoft,
    letterSpacing: 0.3,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: FC.border,
    overflow: 'hidden',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  itemIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: FC.ink,
    letterSpacing: -0.2,
  },
  itemDetail: {
    fontSize: 11.5,
    color: FC.inkSoft,
    marginTop: 1,
    fontWeight: '500',
  },
  itemAmount: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: FC.borderSoft,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: FC.inkSoft,
    letterSpacing: 0.3,
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 56,
    gap: 10,
  },
  emptyEmoji: { fontSize: 42 },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: FC.ink,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    color: FC.inkSoft,
    textAlign: 'center',
    lineHeight: 19,
  },
});
