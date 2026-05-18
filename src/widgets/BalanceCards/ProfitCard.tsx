import { View, Text, StyleSheet } from 'react-native';
import { FC } from '@shared/config';

type Props = { profit: number };

export function ProfitCard({ profit }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.iconWrap}>
        <Text style={styles.iconEmoji}>💰</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.eyebrow}>GANANCIA DE HOY</Text>
        <Text style={styles.amount}>S/ {profit.toFixed(2)}</Text>
        <Text style={styles.caption}>ventas − gastos del negocio</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: FC.yellow,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FCD34D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: { fontSize: 24 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    color: '#854d0e',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  amount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#713f12',
    letterSpacing: -0.8,
    lineHeight: 26,
  },
  caption: {
    fontSize: 11,
    color: '#854d0e',
    marginTop: 4,
    fontWeight: '500',
  },
});
