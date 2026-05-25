import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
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
  category,
  setCategory,
  method,
  setMethod,
  onSave,
  onBack,
  onClose,
}: Props) {
  // Only expenses carry a spending category; a sale (income) doesn't.
  const showCategory = entryType.sign < 0;
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  async function pickFoto() {
    setPhotoError(null);
    setMethod('foto');
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setPhotoError('Necesitamos permiso para usar la cámara.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
      });
      // If the user backs out of the camera, result.canceled is true; just no-op.
      if (!result.canceled && result.assets[0]?.uri) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch {
      setPhotoError('No se pudo abrir la cámara. Intenta de nuevo.');
    }
  }

  function handleMethod(m: 'voz' | 'teclear' | 'foto') {
    if (m === 'foto') {
      pickFoto();
      return;
    }
    setMethod(m);
  }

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
          <Text style={styles.sectionLabel}>¿CÓMO QUIERES ANOTARLO?</Text>
          <View style={styles.methodRow}>
            {METHODS.map((m) => {
              const sel = method === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => handleMethod(m.id)}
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

        {method === 'foto' && (photoUri || photoError) && (
          <View style={styles.photoPreviewBox}>
            {photoUri && (
              <>
                <Image source={{ uri: photoUri }} style={styles.photoPreview} resizeMode="cover" />
                <Pressable onPress={pickFoto} style={styles.photoRetake}>
                  <Text style={styles.photoRetakeText}>Tomar otra</Text>
                </Pressable>
              </>
            )}
            {photoError && <Text style={styles.errorText}>{photoError}</Text>}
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
  photoPreviewBox: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: FC.border,
    padding: 12,
    gap: 10,
    alignItems: 'center',
  },
  photoPreview: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: '#E8EDF2',
  },
  photoRetake: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: FC.borderSoft,
  },
  photoRetakeText: {
    fontSize: 13,
    fontWeight: '600',
    color: FC.ink,
  },
  errorText: {
    fontSize: 13,
    color: FC.red ?? '#E53E3E',
    fontWeight: '500',
    textAlign: 'center',
  },
});
