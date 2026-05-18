import { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FC } from '@shared/config';
import { useHistoryStore } from '@entities/transaction';

const WEEKDAY_LABELS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function startOfWeek(d: Date): number {
  const day = new Date(d);
  const diff = day.getDay(); // 0 = Sunday
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() - diff);
  return day.getTime();
}

export function QuickStats() {
  const transactions = useHistoryStore((s) => s.transactions);

  const { weekTotal, bestDay } = useMemo(() => {
    const weekStart = startOfWeek(new Date());
    let week = 0;
    const byWeekday = new Map<number, number>();
    for (const tx of transactions) {
      if (tx.type !== 'venta') continue;
      if (tx.timestamp < weekStart) continue;
      week += tx.amount;
      const wd = new Date(tx.timestamp).getDay();
      byWeekday.set(wd, (byWeekday.get(wd) ?? 0) + tx.amount);
    }
    let bestWd: number | null = null;
    let bestAmt = 0;
    for (const [wd, amt] of byWeekday) {
      if (amt > bestAmt) {
        bestAmt = amt;
        bestWd = wd;
      }
    }
    return {
      weekTotal: week,
      bestDay: bestWd !== null ? WEEKDAY_LABELS[bestWd] : '—',
    };
  }, [transactions]);

  return (
    <View style={styles.row}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>ESTA SEMANA</Text>
        <Text style={[styles.value, { color: FC.green }]}>S/ {weekTotal.toFixed(0)}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>MEJOR DÍA</Text>
        <Text style={[styles.value, { color: FC.ink }]}>{bestDay}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  eyebrow: {
    fontSize: 11,
    color: FC.inkMuted,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  value: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 4,
    letterSpacing: -0.5,
  },
});
