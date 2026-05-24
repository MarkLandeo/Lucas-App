import { View, Text, StyleSheet } from 'react-native';
import { FC } from '@shared/config';
import { Button, Check } from '@shared/ui';
import type { EntryType } from '@entities/transaction';
import { ModalShell } from './ModalShell';

type Props = {
  visible: boolean;
  entryType: EntryType;
  amount: string;
  newBalance: number;
  balanceLabel?: string;
  onAnother: () => void;
  onDone: () => void;
};

export function RegisterConfirm({
  visible,
  entryType,
  amount,
  newBalance,
  balanceLabel = 'CAJA DEL NEGOCIO AHORA',
  onAnother,
  onDone,
}: Props) {
  const verb =
    entryType.sign > 0 ? 'Vendiste' : entryType.id === 'casa' ? 'Retiraste' : 'Gastaste';
  return (
    <ModalShell visible={visible} title="" onClose={onDone}>
      <View style={styles.body}>
        <View style={styles.iconCircle}>
          <Check size={40} color={FC.green} />
        </View>
        <View>
          <Text style={styles.title}>¡Anotado!</Text>
          <Text style={styles.subtitle}>
            {verb}{' '}
            <Text style={styles.amount}>S/ {Number(amount).toFixed(2)}</Text>
          </Text>
        </View>
        <View style={styles.balanceCard}>
          <Text style={styles.eyebrow}>{balanceLabel}</Text>
          <Text style={styles.balance}>S/ {newBalance.toFixed(2)}</Text>
        </View>
        <View style={{ width: '100%', gap: 8 }}>
          <Button variant="green" onPress={onAnother}>
            Anotar otro
          </Button>
          <Button variant="ghost" onPress={onDone}>
            Volver al inicio
          </Button>
        </View>
      </View>
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  body: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 28,
    gap: 18,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: FC.greenTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: FC.ink,
    letterSpacing: -0.6,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: FC.inkSoft,
    fontWeight: '500',
    textAlign: 'center',
  },
  amount: {
    color: FC.ink,
    fontWeight: '700',
  },
  balanceCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '600',
    color: FC.inkSoft,
    letterSpacing: 0.4,
  },
  balance: {
    fontSize: 28,
    fontWeight: '700',
    color: FC.green,
    marginTop: 4,
    letterSpacing: -0.8,
  },
});
