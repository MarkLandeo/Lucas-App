import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Modal, Alert } from 'react-native';
import { FC } from '@shared/config';
import { Close } from '@shared/ui';
import { ENTRY_TYPES, useHistoryStore, type EntryTypeId, type Transaction } from '@entities/transaction';

type Props = {
  tx: Transaction | null;
  onClose: () => void;
};

/**
 * Lets the user fix or delete a past entry. Editing the amount/type matters most:
 * a mis-dictated amount (70 vs 7) used to be unfixable and corrupted the balance.
 * Writes go through the store, which mirrors them to the backend via the outbox.
 */
export function EditTransactionModal({ tx, onClose }: Props) {
  const update = useHistoryStore((s) => s.updateTransaction);
  const remove = useHistoryStore((s) => s.deleteTransaction);

  const [type, setType] = useState<EntryTypeId>('venta');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (tx) {
      setType(tx.type);
      setAmount(String(tx.amount));
      setNote(tx.note ?? '');
    }
  }, [tx]);

  const amountValid = parseFloat(amount) > 0;

  function handleSave() {
    if (!tx || !amountValid) return;
    update(tx.id, {
      type,
      amount: parseFloat(amount),
      note: note.trim() || undefined,
    });
    onClose();
  }

  function handleDelete() {
    if (!tx) return;
    Alert.alert('Eliminar registro', '¿Seguro que quieres borrar este registro? No se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          remove(tx.id);
          onClose();
        },
      },
    ]);
  }

  return (
    <Modal visible={tx != null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
      </View>
      <View style={styles.sheet}>
        <View style={styles.handleRow}>
          <View style={styles.handle} />
        </View>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Editar registro</Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Close />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28, gap: 16 }}>
          <View>
            <Text style={styles.label}>Tipo</Text>
            <View style={styles.typeGrid}>
              {ENTRY_TYPES.map((t) => {
                const active = t.id === type;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => setType(t.id)}
                    style={[
                      styles.typePill,
                      { borderColor: active ? FC.green : FC.border, backgroundColor: active ? FC.greenTint : '#fff' },
                    ]}
                  >
                    <Text style={{ fontSize: 16 }}>{t.emoji}</Text>
                    <Text style={[styles.typeLabel, { color: active ? FC.green : FC.ink }]}>{t.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View>
            <Text style={styles.label}>Monto</Text>
            <View style={styles.amountRow}>
              <Text style={styles.currency}>S/</Text>
              <TextInput
                value={amount}
                onChangeText={(v) => setAmount(v.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={FC.inkMuted}
                style={styles.amountInput}
              />
            </View>
          </View>

          <View>
            <Text style={styles.label}>Nota (opcional)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="ej: venta de remeras"
              placeholderTextColor={FC.inkMuted}
              style={styles.noteInput}
            />
          </View>

          <Pressable
            disabled={!amountValid}
            onPress={handleSave}
            style={[styles.primaryBtn, !amountValid && { opacity: 0.5 }]}
          >
            <Text style={styles.primaryBtnText}>✓ Guardar cambios</Text>
          </Pressable>

          <Pressable onPress={handleDelete} style={styles.deleteBtn}>
            <Text style={styles.deleteBtnText}>🗑  Eliminar registro</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,20,25,0.45)' },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '88%',
    backgroundColor: FC.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  handleRow: { alignItems: 'center', paddingVertical: 10 },
  handle: { width: 36, height: 4, borderRadius: 999, backgroundColor: FC.border },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: { fontSize: 17, fontWeight: '700', color: FC.ink, letterSpacing: -0.4 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: FC.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 12, fontWeight: '700', color: FC.inkSoft, marginBottom: 8, letterSpacing: 0.2 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  typeLabel: { fontSize: 12.5, fontWeight: '600' },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: FC.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  currency: { fontSize: 22, fontWeight: '600', color: FC.inkSoft },
  amountInput: { flex: 1, fontSize: 34, fontWeight: '700', color: FC.green, letterSpacing: -1, padding: 0 },
  noteInput: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: FC.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '500',
    color: FC.ink,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: FC.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  deleteBtn: { height: 48, alignItems: 'center', justifyContent: 'center' },
  deleteBtnText: { fontSize: 14, fontWeight: '600', color: FC.red },
});
