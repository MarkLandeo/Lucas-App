import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { FC } from '@shared/config';
import { Button, TextInput as FCTextInput } from '@shared/ui';
import type { EntryType } from '@entities/transaction';
import { ModalShell } from './ModalShell';

type Props = {
  visible: boolean;
  entryType: EntryType;
  amount: string;
  setAmount: (v: string) => void;
  note: string;
  setNote: (v: string) => void;
  method: 'voz' | 'teclear' | 'foto';
  setMethod: (m: 'voz' | 'teclear' | 'foto') => void;
  onSave: () => void;
  onBack: () => void;
  onClose: () => void;
};

const METHODS = [
  { id: 'voz' as const, label: 'Voz', icon: '🎤' },
  { id: 'teclear' as const, label: 'Teclear', icon: '⌨️' },
  { id: 'foto' as const, label: 'Foto boleta', icon: '📷' },
];

export function RegisterStep2({
  visible,
  entryType,
  amount,
  setAmount,
  note,
  setNote,
  method,
  setMethod,
  onSave,
  onBack,
  onClose,
}: Props) {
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

        <View>
          <Text style={styles.sectionLabel}>¿CÓMO QUIERES ANOTARLO?</Text>
          <View style={styles.methodRow}>
            {METHODS.map((m) => {
              const sel = method === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setMethod(m.id)}
                  style={[
                    styles.methodBtn,
                    { backgroundColor: sel ? FC.green : '#fff', borderColor: sel ? FC.green : FC.border },
                  ]}
                >
                  <Text style={{ fontSize: 22 }}>{m.icon}</Text>
                  <Text style={[styles.methodLabel, { color: sel ? '#fff' : FC.ink }]}>{m.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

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
  methodRow: {
    flexDirection: 'row',
    gap: 8,
  },
  methodBtn: {
    flex: 1,
    height: 72,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  methodLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
});
