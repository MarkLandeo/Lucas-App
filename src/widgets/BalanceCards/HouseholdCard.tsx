import { View, Text, StyleSheet } from 'react-native';
import { FC } from '@shared/config';
import { ArrowDown } from '@shared/ui';

type Props = { householdBalance: number };

export function HouseholdCard({ householdBalance }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.emoji}>🏠</Text>
        <Text style={styles.eyebrow}>PARA MI CASA</Text>
      </View>
      <View style={styles.bottomRow}>
        <View style={styles.amountRow}>
          <Text style={styles.currency}>S/</Text>
          <Text style={styles.amount}>{householdBalance.toFixed(2)}</Text>
        </View>
        <View style={styles.pill}>
          <ArrowDown />
          <Text style={styles.pillText}>−S/50 hoy</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  emoji: { fontSize: 14 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: FC.inkSoft,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  currency: {
    fontSize: 14,
    fontWeight: '600',
    color: FC.inkSoft,
  },
  amount: {
    fontSize: 30,
    fontWeight: '700',
    color: FC.ink,
    letterSpacing: -1,
    lineHeight: 32,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FEF3C7',
    borderRadius: 999,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#A16207',
  },
});
