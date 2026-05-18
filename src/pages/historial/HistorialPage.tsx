import { useState, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { ScreenHeader } from '@widgets/ScreenHeader';
import { FilterPills, type HistoryFilter } from '@features/filter-history';
import { HISTORY_DATA, type HistoryItem } from '@entities/transaction';

function passesFilter(item: HistoryItem, filter: HistoryFilter): boolean {
  if (filter === 'todo') return true;
  if (filter === 'ventas') return item.type === 'venta';
  if (filter === 'gastos') return item.type === 'gasto' || item.type === 'mercaderia';
  if (filter === 'casa') return item.type === 'casa';
  return false;
}

export function HistorialPage() {
  const [filter, setFilter] = useState<HistoryFilter>('todo');

  const filtered = useMemo(
    () => HISTORY_DATA.map((d) => ({ ...d, items: d.items.filter((it) => passesFilter(it, filter)) })),
    [filter],
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <ScreenHeader title="Historial" subtitle="Todo lo que has anotado" />
      <FilterPills active={filter} onChange={setFilter} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        {filtered.map((day, di) => {
          if (!day.items.length) return null;
          const labelDay = di === 0 ? 'hoy' : di === 1 ? 'ayer' : 'del día';
          return (
            <View key={di} style={{ marginBottom: 18 }}>
              <Text style={styles.dayLabel}>{day.day}</Text>
              <View style={styles.card}>
                {day.items.map((it, i) => (
                  <View
                    key={i}
                    style={[
                      styles.item,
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
                            it.sign > 0
                              ? FC.greenTint
                              : it.type === 'casa'
                              ? '#FEF3C7'
                              : '#F1F5F9',
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 18 }}>{it.emoji}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemLabel}>{it.label}</Text>
                      <Text style={styles.itemDetail}>{it.detail}</Text>
                    </View>
                    <Text
                      style={[
                        styles.itemAmount,
                        { color: it.sign > 0 ? FC.greenScore : FC.ink },
                      ]}
                    >
                      {it.sign > 0 ? '+' : '−'}S/{it.amount.toFixed(2)}
                    </Text>
                  </View>
                ))}
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>TOTAL {labelDay.toUpperCase()}</Text>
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
          );
        })}
      </ScrollView>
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
});
