import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FC } from '@shared/config';
import { ChevronRight } from '@shared/ui';

type Props = {
  totalOwed: number;
  count: number;
  onPress: () => void;
};

export function FiadosCard({ totalOwed, count, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.iconBox}>
        <Text style={{ fontSize: 20 }}>📒</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>Fiados por cobrar</Text>
        <Text style={styles.sub}>
          {count === 0
            ? 'Anota a quién le fías'
            : `${count} ${count === 1 ? 'persona te debe' : 'personas te deben'}`}
        </Text>
      </View>
      <Text style={styles.amount}>S/{totalOwed.toFixed(2)}</Text>
      <ChevronRight />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: FC.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FEF9C3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 14.5, fontWeight: '700', color: FC.ink, letterSpacing: -0.2 },
  sub: { fontSize: 12, color: FC.inkSoft, fontWeight: '500', marginTop: 1 },
  amount: { fontSize: 16, fontWeight: '800', color: FC.ink, letterSpacing: -0.3 },
});
