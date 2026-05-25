import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { FC } from '@shared/config';
import { Button, TextInput as FCTextInput } from '@shared/ui';
import { ENTRY_CATEGORIES, type EntryType, type EntryCategoryId } from '@entities/transaction';
import { ModalShell } from './ModalShell';

type Props = {
  visible: boolean;
  entryType: EntryType;
  amount: string;
  setAmount: (v: string) => void;
  note: string;
  setNote: (v: string) => void;
  category: EntryCategoryId | null;
  setCategory: (c: EntryCategoryId | null) => void;
  onSave: () => void;
  onBack: () => void;
  onClose: () => void;
};

// Reached only after the user already chose to type the entry, so this screen
// just asks the amount (+ category for expenses) and a note — no "how do you
// want to record it?" step, which was redundant here.
export function RegisterStep2({
  visible,
  entryType,
  amount,
  setAmount,
  note,
  setNote,
  category,
  setCategory,
  onSave,
  onBack,
  onClose,
}: Props) {
  // Only expenses carry a spending category; a sale (income) doesn't.
  const showCategory = entryType.sign < 0;

  return (
    <ModalShell
      visible={visible}
      title={entryType.label}
      onBack={onBack}
      onClose={onClose}
      footer={
        <Button variant="orange" onPress={onSave} disabled={!amount}>
          Guardar
        </Button>
      }
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 8, gap: 22 }}>
        <View style={styles.amountCard}>
          <Text style={styles.question}>¿Cuánto fue?</Text>
          <View style={styles.amountRow}>
            <Text style={styles.currency}>S/</Text>
            <TextInput
              autoFocus
              value={amount}
              onChangeText={(v) => setAmount(v.replace(/[^0-9.]/g, ''))}
              placeholder="0.00"
              placeholderTextColor={FC.inkMuted}
              keyboardType="decimal-pad"
              style={[styles.amountInput, { color: entryType.sign > 0 ? FC.green : FC.ink }]}
            />
          </View>
        </View>

        {showCategory && (
          <View>
            <Text style={styles.sectionLabel}>¿EN QUÉ FUE EL GASTO?</Text>
            <View style={styles.catWrap}>
              {ENTRY_CATEGORIES.map((c) => {
                const sel = category === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setCategory(c.id)}
                    style={[
                      styles.catChip,
                      { backgroundColor: sel ? FC.green : '#fff', borderColor: sel ? FC.green : FC.border },
                    ]}
                  >
                    <Text style={{ fontSize: 14 }}>{c.emoji}</Text>
                    <Text style={[styles.catLabel, { color: sel ? '#fff' : FC.ink }]}>{c.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <View>
          <Text style={styles.sectionLabel}>NOTA (OPCIONAL)</Text>
          <FCTextInput value={note} onChange={setNote} placeholder="ej: venta de 3 blusas" />
        </View>
      </ScrollView>
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  amountCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 26,
    paddingHorizontal: 20,
    borderWidth: 1.5,
    borderColor: FC.border,
    alignItems: 'center',
    gap: 4,
  },
  question: {
    fontSize: 13,
    fontWeight: '600',
    color: FC.inkSoft,
    marginBottom: 4,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  currency: {
    fontSize: 24,
    color: FC.inkSoft,
    fontWeight: '600',
  },
  amountInput: {
    width: 200,
    fontSize: 56,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -2,
    paddingVertical: 0,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: FC.inkSoft,
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  catWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  catLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
});
