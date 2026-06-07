import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Modal, Alert } from 'react-native';
import { FC } from '@shared/config';
import { Close } from '@shared/ui';
import { useFiadoStore, type Fiado } from '@entities/fiado';

type Props = {
  fiado: Fiado | null;
  onClose: () => void;
};

/**
 * Corrects or deletes a single fiado entry (wrong name / amount / product) — the
 * pending QA feature. Writes go through the store, which mirrors them to the
 * backend via the outbox.
 */
export function EditFiadoModal({ fiado, onClose }: Props) {
  const edit = useFiadoStore((s) => s.editFiado);
  const remove = useFiadoStore((s) => s.removeFiado);

  const [person, setPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [product, setProduct] = useState('');

  useEffect(() => {
    if (fiado) {
      setPerson(fiado.person);
      setAmount(String(fiado.amount));
      setProduct(fiado.product ?? '');
    }
  }, [fiado]);

  const valid = person.trim().length > 0 && parseFloat(amount) > 0;

  function handleSave() {
    if (!fiado || !valid) return;
    edit(fiado.id, {
      person: person.trim(),
      amount: parseFloat(amount),
      product: product.trim() || undefined,
    });
    onClose();
  }

  function handleDelete() {
    if (!fiado) return;
    Alert.alert('Borrar fiado', `¿Borrar el fiado de ${fiado.person}? No se puede deshacer.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          remove(fiado.id);
          onClose();
        },
      },
    ]);
  }

  return (
    <Modal visible={fiado != null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
      </View>
      <View style={styles.sheet}>
        <View style={styles.handleRow}>
          <View style={styles.handle} />
        </View>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Editar fiado</Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Close />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28, gap: 16 }}>
          <View>
            <Text style={styles.label}>¿A quién le fiaste?</Text>
            <TextInput
              value={person}
              onChangeText={setPerson}
              placeholder="ej: doña Rosario"
              placeholderTextColor={FC.inkMuted}
              style={styles.noteInput}
            />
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
            <Text style={styles.label}>¿Qué fiaste? (opcional)</Text>
            <TextInput
              value={product}
              onChangeText={setProduct}
              placeholder="ej: azúcar"
              placeholderTextColor={FC.inkMuted}
              style={styles.noteInput}
            />
          </View>

          <Pressable
            disabled={!valid}
            onPress={handleSave}
            style={[styles.primaryBtn, !valid && { opacity: 0.5 }]}
          >
            <Text style={styles.primaryBtnText}>✓ Guardar cambios</Text>
          </Pressable>

          <Pressable onPress={handleDelete} style={styles.deleteBtn}>
            <Text style={styles.deleteBtnText}>🗑  Borrar fiado</Text>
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
