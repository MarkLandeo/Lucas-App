import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { FC } from '@shared/config';
import { ChevronRight } from '@shared/ui';
import { ENTRY_TYPES, type EntryType } from '@entities/transaction';
import { ModalShell } from './ModalShell';

type Props = {
  visible: boolean;
  onPick: (t: EntryType) => void;
  onClose: () => void;
};

export function RegisterStep1({ visible, onPick, onClose }: Props) {
  return (
    <ModalShell visible={visible} title="¿Qué pasó?" onClose={onClose}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24, gap: 10 }}>
        {ENTRY_TYPES.filter((t) => t.target === 'business').map((t) => (
          <Pressable
            key={t.id}
            onPress={() => onPick(t)}
            style={({ pressed }) => [
              styles.card,
              pressed && { borderColor: FC.green, transform: [{ translateY: -1 }] },
            ]}
          >
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor:
                    t.id === 'venta' ? FC.greenTint : t.id === 'casa' ? '#FEF3C7' : '#F1F5F9',
                },
              ]}
            >
              <Text style={styles.emoji}>{t.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{t.label}</Text>
              <Text style={styles.sublabel}>{t.sublabel}</Text>
            </View>
            <ChevronRight />
          </Pressable>
        ))}
      </ScrollView>
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: FC.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: FC.ink,
    letterSpacing: -0.2,
  },
  sublabel: {
    fontSize: 12,
    color: FC.inkSoft,
    marginTop: 2,
    fontWeight: '500',
  },
});
