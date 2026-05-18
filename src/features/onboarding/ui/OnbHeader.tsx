import { View, Pressable, Text, StyleSheet } from 'react-native';
import { FC } from '@shared/config';
import { ChevronLeft } from '@shared/ui';

type Props = { step: number; total?: number; onBack: () => void };

export function OnbHeader({ step, total = 3, onBack }: Props) {
  return (
    <View style={styles.container}>
      <Pressable onPress={onBack} style={styles.backBtn}>
        <ChevronLeft size={14} color={FC.ink} />
      </Pressable>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={styles.stepLabel}>
          {step} DE {total}
        </Text>
        <View style={styles.progressRow}>
          {Array.from({ length: total }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.progressDot,
                { backgroundColor: i < step ? FC.green : FC.border },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: FC.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: FC.inkMuted,
    letterSpacing: 0.4,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 4,
  },
  progressDot: {
    flex: 1,
    height: 4,
    borderRadius: 999,
  },
});
