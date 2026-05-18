import { View, Text, StyleSheet } from 'react-native';
import { FC } from '@shared/config';

export function QuickStats() {
  return (
    <View style={styles.row}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>ESTA SEMANA</Text>
        <Text style={[styles.value, { color: FC.green }]}>S/ 480</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>MEJOR DÍA</Text>
        <Text style={[styles.value, { color: FC.ink }]}>Sábado</Text>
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
