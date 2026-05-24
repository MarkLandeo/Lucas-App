import { View, Text, Pressable, Alert, StyleSheet } from 'react-native';
import { FC } from '@shared/config';

type Props = {
  householdBalance: number;
  monthWithdrawn: number;
  monthSpent: number;
  onSpend: () => void;
  onReset: () => void;
};

export function HouseholdCard({
  householdBalance,
  monthWithdrawn,
  monthSpent,
  onSpend,
  onReset,
}: Props) {
  function confirmReset() {
    Alert.alert(
      'Reiniciar "Para mi casa"',
      `Vas a dejar este saldo en S/ 0.00 (ahora tienes S/ ${householdBalance.toFixed(
        2,
      )}). Esto no cambia tu caja del negocio ni tu historial.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Reiniciar', style: 'destructive', onPress: onReset },
      ],
    );
  }

  const hasMonthMovement = monthWithdrawn > 0 || monthSpent > 0;

  return (
    <Pressable onLongPress={confirmReset} delayLongPress={500} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.eyebrowWrap}>
          <Text style={styles.emoji}>🏠</Text>
          <Text style={styles.eyebrow}>PARA MI CASA</Text>
        </View>
        <Pressable
          onPress={onSpend}
          hitSlop={8}
          style={({ pressed }) => [styles.spendBtn, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.spendBtnText}>− Gastar</Text>
        </Pressable>
      </View>

      <View style={styles.amountRow}>
        <Text style={styles.currency}>S/</Text>
        <Text style={styles.amount}>{householdBalance.toFixed(2)}</Text>
      </View>

      <Text style={styles.caption}>
        {hasMonthMovement
          ? `Retirado S/${monthWithdrawn.toFixed(0)} · Gastado S/${monthSpent.toFixed(
              0,
            )} este mes`
          : 'Aún no has movido plata para la casa este mes'}
      </Text>
    </Pressable>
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
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  eyebrowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emoji: { fontSize: 14 },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: FC.inkSoft,
  },
  spendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FEF3C7',
    borderRadius: 999,
  },
  spendBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#A16207',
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
  caption: {
    fontSize: 12,
    fontWeight: '500',
    color: FC.inkSoft,
    marginTop: 6,
  },
});
