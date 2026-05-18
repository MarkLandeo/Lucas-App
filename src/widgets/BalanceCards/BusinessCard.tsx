import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from './gradient';
import { FC } from '@shared/config';
import { ArrowUp } from '@shared/ui';

type Props = { businessBalance: number; salesToday: number };

export function BusinessCard({ businessBalance, salesToday }: Props) {
  return (
    <LinearGradient colors={[FC.greenSoft, FC.green]} style={styles.card}>
      <View style={styles.decorCircle} />
      <View style={styles.headerRow}>
        <Text style={styles.emoji}>🏪</Text>
        <Text style={styles.eyebrow}>CAJA DEL NEGOCIO</Text>
      </View>
      <View style={styles.amountRow}>
        <Text style={styles.currency}>S/</Text>
        <Text
          style={styles.amount}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {businessBalance.toFixed(2)}
        </Text>
      </View>
      <View style={styles.pill}>
        <ArrowUp size={10} color="#fff" />
        <Text style={styles.pillText}>+S/{salesToday.toFixed(0)} de ventas hoy</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 22,
    overflow: 'hidden',
    shadowColor: FC.green,
    shadowOpacity: 0.25,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 18 },
    elevation: 8,
  },
  decorCircle: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  emoji: { fontSize: 16 },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: 'rgba(255,255,255,0.85)',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: 12,
    paddingRight: 16,
  },
  currency: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
  },
  amount: {
    flexShrink: 1,
    fontSize: 44,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -1.6,
    lineHeight: 46,
  },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
});
